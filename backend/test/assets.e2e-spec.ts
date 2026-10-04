import { createHash } from 'node:crypto';
import {
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import sharp from 'sharp';

import { INPUT_IMAGE_LIMITS } from '../src/libs/config';
import { createFakeOpenAI } from './helpers/fake-openai';
import {
  createTestApp,
  readyOpenAI,
  type TestApp,
  TEST_ORIGIN,
} from './helpers/test-app';
import { TestDatabase } from './helpers/test-database';
import {
  makeAnimatedWebp,
  makeApng,
  makeCorruptPng,
  makeGif,
  makeJpeg,
  makePng,
  makeRotatedJpeg,
  makeTooManyPixelsPng,
  makeWebp,
} from './helpers/test-images';

interface UploadBody {
  id: string;
  role: string;
  url: string;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
}

interface ErrorBody {
  error: { code: string; message: string };
}

describe('Assets API (e2e)', () => {
  let database: TestDatabase;
  let testApp: TestApp;

  beforeAll(async () => {
    database = await TestDatabase.open();
  });

  beforeEach(async () => {
    await database.reset();
    const { client } = createFakeOpenAI([]);
    testApp = await createTestApp({ openai: readyOpenAI(client) });
  });

  afterEach(async () => {
    await testApp.close();
  });

  afterAll(async () => {
    await database.close();
  });

  function upload(bytes: Buffer, role = 'product', filename = 'photo.png') {
    return testApp
      .http()
      .post('/api/assets')
      .set('Origin', TEST_ORIGIN)
      .field('role', role)
      .attach('file', bytes, { filename, contentType: 'image/png' });
  }

  it('stores a product PNG with alpha byte-for-byte and serves it back', async () => {
    const png = await makePng({ width: 32, height: 40, alpha: true });
    const response = await upload(png).expect(201);
    const body = response.body as UploadBody;
    expect(body).toEqual({
      id: expect.any(String) as string,
      role: 'product',
      url: `/api/assets/${body.id}`,
      mimeType: 'image/png',
      width: 32,
      height: 40,
      bytes: png.length,
    });
    const served = await testApp.http().get(body.url).buffer(true).expect(200);
    expect(served.headers['content-type']).toBe('image/png');
    expect(served.headers['x-content-type-options']).toBe('nosniff');
    expect(served.headers['content-disposition']).toMatch(
      /^inline; filename="product-[0-9a-f]{8}\.png"$/,
    );
    expect(Buffer.compare(served.body as Buffer, png)).toBe(0);
    expect((await sharp(served.body as Buffer).metadata()).hasAlpha).toBe(true);
  });

  it('accepts inspiration JPEG and static WebP, ignoring the client MIME and file name', async () => {
    const jpeg = await upload(
      await makeJpeg({ width: 50, height: 40 }),
      'inspiration',
      '../../evil.gif',
    ).expect(201);
    expect(jpeg.body).toMatchObject({
      role: 'inspiration',
      mimeType: 'image/jpeg',
    });
    const webp = await upload(
      await makeWebp({ width: 20, height: 20 }),
      'inspiration',
    ).expect(201);
    expect(webp.body).toMatchObject({
      mimeType: 'image/webp',
      width: 20,
      height: 20,
    });
  });

  it('normalizes EXIF orientation only when needed', async () => {
    const rotated = await upload(await makeRotatedJpeg()).expect(201);
    expect(rotated.body).toMatchObject({ width: 20, height: 40 });
    const stored = await testApp
      .http()
      .get((rotated.body as UploadBody).url)
      .buffer(true);
    const metadata = await sharp(stored.body as Buffer).metadata();
    expect(metadata.orientation ?? 1).toBe(1);
    expect([metadata.width, metadata.height]).toEqual([20, 40]);

    const upright = await makeJpeg({ width: 30, height: 30 });
    const kept = await upload(upright).expect(201);
    const rows = await database.pool.query<{ sha256: string }>(
      'select sha256 from assets where id = $1',
      [(kept.body as UploadBody).id],
    );
    expect(rows.rows[0].sha256).toBe(
      createHash('sha256').update(upright).digest('hex'),
    );
  });

  it.each([
    ['GIF (wrong type)', makeGif, 400, 'unsupported_format'],
    ['animated WebP', makeAnimatedWebp, 400, 'animated'],
    ['APNG', makeApng, 400, 'animated'],
    ['corrupt PNG', makeCorruptPng, 400, 'corrupt'],
    ['>30 MP PNG', makeTooManyPixelsPng, 400, 'too_many_pixels'],
    [
      'text file',
      () => Promise.resolve(Buffer.from('hello')),
      400,
      'unsupported_format',
    ],
  ])('rejects %s', async (_label, make, status, code) => {
    const response = await upload(await make()).expect(status);
    expect((response.body as ErrorBody).error.code).toBe(code);
    expect(await database.pool.query('select 1 from assets')).toMatchObject({
      rowCount: 0,
    });
  });

  it('rejects files over 10 MiB with 413 before decoding', async () => {
    const oversize = Buffer.alloc(INPUT_IMAGE_LIMITS.MAX_FILE_BYTES + 1, 1);
    const response = await upload(oversize).expect(413);
    expect((response.body as ErrorBody).error.code).toBe('file_too_large');
  });

  it.each([
    [
      'missing role',
      (b: Buffer) =>
        testApp
          .http()
          .post('/api/assets')
          .set('Origin', TEST_ORIGIN)
          .attach('file', b, 'a.png'),
      'invalid_request',
    ],
    ['output role', (b: Buffer) => upload(b, 'output'), 'invalid_request'],
    [
      'no file',
      () =>
        testApp
          .http()
          .post('/api/assets')
          .set('Origin', TEST_ORIGIN)
          .field('role', 'product'),
      'file_required',
    ],
    [
      'two files',
      (b: Buffer) => upload(b).attach('file', b, 'b.png'),
      'invalid_upload',
    ],
    [
      'extra field',
      (b: Buffer) => upload(b).field('other', 'x'),
      'invalid_upload',
    ],
  ])('rejects an upload with %s', async (_label, send, code) => {
    const png = await makePng({ width: 8, height: 8 });
    const response = await send(png).expect(400);
    expect((response.body as ErrorBody).error.code).toBe(code);
  });

  it.each([
    ['missing', undefined],
    ['foreign', 'https://evil.example'],
    ['look-alike', 'http://127.0.0.1:5174'],
  ])(
    'rejects uploads with a %s Origin (403) without storing anything',
    async (_label, origin) => {
      const png = await makePng({ width: 8, height: 8 });
      const pending = testApp
        .http()
        .post('/api/assets')
        .field('role', 'product')
        .attach('file', png, 'a.png');
      const response = await (
        origin ? pending.set('Origin', origin) : pending
      ).expect(403);
      expect((response.body as ErrorBody).error.code).toBe('forbidden_origin');
      expect(
        await readdir(join(testApp.runtime.config.storageRoot, 'inputs')),
      ).toEqual([]);
    },
  );

  it.each([
    ['/api/assets/not-a-uuid', 400],
    ['/api/assets/..%2F..%2Fetc%2Fpasswd', 400],
    ['/api/assets/%2e%2e%2f.env', 400],
    ['/api/assets/../../.env', 404],
    ['/api/assets/00000000-0000-4000-8000-000000000000', 404],
  ])(
    'never serves files outside known assets: GET %s → %i',
    async (path, status) => {
      const response = await testApp.http().get(path).expect(status);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(JSON.stringify(response.body)).not.toContain('DATABASE_URL');
    },
  );

  it.each([
    ['an existing file outside the root', true],
    ['a missing file', false],
  ])(
    'refuses a stored path that escapes through a symlink to %s',
    async (_label, exists) => {
      const created = await upload(
        await makePng({ width: 8, height: 8 }),
      ).expect(201);
      const id = (created.body as UploadBody).id;
      const outside = await mkdtemp(join(tmpdir(), 'genimage-v2-outside-'));
      if (exists) {
        await writeFile(
          join(outside, 'secret.png'),
          await makePng({ width: 4, height: 4 }),
        );
      }
      await symlink(
        outside,
        join(testApp.runtime.config.storageRoot, 'inputs', 'escape'),
      );
      await database.pool.query(
        'update assets set relative_path = $1 where id = $2',
        ['inputs/escape/secret.png', id],
      );
      const response = await testApp
        .http()
        .get(`/api/assets/${id}`)
        .expect(404);
      expect((response.body as ErrorBody).error.code).toBe('not_found');
      await rm(outside, { recursive: true, force: true });
    },
  );

  it('refuses a stored path with traversal segments', async () => {
    const created = await upload(await makePng({ width: 8, height: 8 })).expect(
      201,
    );
    const id = (created.body as UploadBody).id;
    await database.pool.query(
      'update assets set relative_path = $1 where id = $2',
      ['../../../../etc/hosts', id],
    );
    const response = await testApp.http().get(`/api/assets/${id}`).expect(404);
    expect((response.body as ErrorBody).error.code).toBe('not_found');
  });

  it('writes no temp files after successful uploads', async () => {
    await upload(await makePng({ width: 8, height: 8 })).expect(201);
    expect(
      await readdir(join(testApp.runtime.config.storageRoot, 'tmp')),
    ).toEqual([]);
    const [file] = await readdir(
      join(testApp.runtime.config.storageRoot, 'inputs'),
    );
    expect(file).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(
      (await readFile(join(testApp.runtime.config.storageRoot, 'inputs', file)))
        .length,
    ).toBeGreaterThan(0);
  });
});
