import { randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import sharp from 'sharp';

import { AssetStorageClient } from '../src/assets/asset-storage.client';
import { AssetsRepository } from '../src/assets/assets.repository';
import { BACKEND_PATHS, EXACT_COPY_MARKERS } from '../src/libs/config';
import type { GenerationView } from '../src/libs/types/generation.types';
import {
  apiErrorBody,
  type CapturedRequest,
  createFakeOpenAI,
  FAKE_API_KEY,
  type FakeReplySource,
} from './helpers/fake-openai';
import {
  type ErrorBody,
  generationBody,
  imageReply,
  PREPARED,
  promptReply,
  SELLER,
  submit,
  type SubmitBody,
  uploadInputs,
} from './helpers/generation-helpers';
import {
  createTestApp,
  readyOpenAI,
  SENTINEL_API_KEY,
  type TestApp,
} from './helpers/test-app';
import { TestDatabase } from './helpers/test-database';

describe('Generation task, reads and downloads (e2e)', () => {
  let database: TestDatabase;
  let testApp: TestApp;
  let requests: CapturedRequest[];
  const responses: string[] = [];

  beforeAll(async () => {
    database = await TestDatabase.open();
  });

  afterEach(async () => {
    await testApp.close();
  });

  afterAll(async () => {
    await database.close();
  });

  async function start(
    replies: FakeReplySource[],
    overrides: Record<string, string> = {},
  ): Promise<void> {
    await database.reset();
    const fake = createFakeOpenAI(replies);
    requests = fake.requests;
    testApp = await createTestApp({
      openai: readyOpenAI(fake.client, overrides),
    });
  }

  /** Submits one generation, waits for the in-process task, returns its view. */
  async function runOne(inspiration?: {
    galleryId: string;
  }): Promise<GenerationView> {
    const { productId, inspirationId } = await uploadInputs(testApp);
    const accepted = await submit(
      testApp,
      generationBody(productId, inspiration ?? { assetId: inspirationId }),
    ).expect(202);
    responses.push(JSON.stringify(accepted.body));
    expect((accepted.body as SubmitBody).status).toBe('preparing_prompt');
    await testApp.runner.whenIdle();
    return getView((accepted.body as SubmitBody).id);
  }

  async function getView(id: string): Promise<GenerationView> {
    const response = await testApp
      .http()
      .get(`/api/generations/${id}`)
      .expect(200);
    responses.push(JSON.stringify(response.body));
    return response.body as GenerationView;
  }

  it('runs prompt → persisted final prompt → image → saved output → completed', async () => {
    const seenBeforeImage: Record<string, unknown>[] = [];
    await start([
      promptReply(),
      async (request) => {
        const id = (
          await database.pool.query<{ id: string }>(
            'select id from generations',
          )
        ).rows[0].id;
        seenBeforeImage.push({
          ...(await database.generationRow(id)),
          sentPrompt: request.form?.get('prompt'),
        });
        return imageReply();
      },
    ]);
    const view = await runOne();

    expect(requests).toHaveLength(2);
    expect(seenBeforeImage[0]).toMatchObject({
      status: 'generating_image',
      generation_prompt: PREPARED.generationPrompt,
      prompt_request_id: 'req_prompt_1',
    });
    expect(seenBeforeImage[0].final_prompt).toBe(seenBeforeImage[0].sentPrompt);

    expect(view).toMatchObject({
      source: 'api',
      status: 'completed',
      conceptSummary: PREPARED.conceptSummary,
      warnings: PREPARED.warnings,
      settings: {
        model: 'gpt-test-image',
        size: '1024x1280',
        quality: 'high',
        format: 'png',
      },
      output: { width: 1024, height: 1280 },
      error: null,
      inputs: {
        seller: SELLER,
        product: { role: 'product' },
        inspiration: { role: 'inspiration', galleryId: null },
      },
    });
    expect(view.prompt).toContain(
      `${EXACT_COPY_MARKERS.START}\n${SELLER.exactText}\n${EXACT_COPY_MARKERS.END}`,
    );
    expect(view.durationMs).toEqual(expect.any(Number));
    expect(view.output?.fileName).toMatch(
      /^genimage-\d{8}-\d{6}-[0-9a-f]{8}\.png$/,
    );
    expect(view.output?.downloadUrl).toBe(
      `/api/generations/${view.id}/download`,
    );

    const row = await database.generationRow(view.id);
    expect(row).toMatchObject({
      prompt_request_id: 'req_prompt_1',
      image_request_id: 'req_image_1',
      prompt_usage: expect.objectContaining({ input_tokens: 1200 }) as unknown,
      image_usage: expect.objectContaining({ output_tokens: 4000 }) as unknown,
    });
    expect(row.prompt_duration_ms).toEqual(expect.any(Number));
    expect(row.image_duration_ms).toEqual(expect.any(Number));
    expect(row.settings).toMatchObject({
      maxRetries: 0,
      imageModel: 'gpt-test-image',
    });
  });

  it('sends the gallery file bytes as image 2 and reuses one gallery asset', async () => {
    await start([
      promptReply(),
      await imageReply(),
      promptReply('p2'),
      await imageReply('i2'),
    ]);
    const first = await runOne({ galleryId: 'oval-mirror' });
    expect(first.inputs.inspiration).toMatchObject({
      galleryId: 'oval-mirror',
      width: 563,
      height: 704,
    });
    const images = requests[1].form?.getAll('image[]') ?? [];
    const galleryBytes = await readFile(
      join(BACKEND_PATHS.GALLERY_DIR, 'oval-mirror.jpg'),
    );
    expect(images).toHaveLength(2);
    expect(
      Buffer.compare(
        Buffer.from(await (images[1] as Blob).arrayBuffer()),
        galleryBytes,
      ),
    ).toBe(0);

    const second = await runOne({ galleryId: 'oval-mirror' });
    expect(second.inputs.inspiration.id).toBe(first.inputs.inspiration.id);
    const galleryRows = await database.pool.query(
      `select id from assets where source = 'gallery'`,
    );
    expect(galleryRows.rowCount).toBe(1);
  });

  it('keeps the prompt and releases the slot when the image call fails', async () => {
    await start([
      promptReply(),
      {
        status: 500,
        body: apiErrorBody('server_error', 'server_error'),
        requestId: 'req_image_500',
      },
      promptReply('p2'),
      await imageReply('i2'),
    ]);
    const failed = await runOne();
    expect(failed).toMatchObject({
      status: 'failed',
      output: null,
      error: {
        stage: 'generating_image',
        kind: 'upstream',
        outcomeUnknown: false,
        mayChargeAgain: true,
      },
    });
    expect(failed.prompt).toContain(PREPARED.generationPrompt);
    expect((await database.generationRow(failed.id)).image_request_id).toBe(
      'req_image_500',
    );
    const next = await runOne();
    expect(next.status).toBe('completed');
  });

  it.each([
    [
      'refused image',
      [
        promptReply(),
        { status: 400, body: apiErrorBody('moderation_blocked') },
      ],
      'generating_image',
      'refused',
      false,
      true,
    ],
    [
      'billing on the prompt call',
      [
        {
          status: 429,
          body: apiErrorBody('insufficient_quota', 'insufficient_quota'),
        },
      ],
      'preparing_prompt',
      'billing_or_quota',
      false,
      false,
    ],
    [
      'invalid prompt output',
      [
        {
          status: 200,
          body: {
            id: 'r',
            object: 'response',
            status: 'completed',
            output: [
              {
                type: 'message',
                content: [{ type: 'output_text', text: 'not json' }],
              },
            ],
          },
        },
      ],
      'preparing_prompt',
      'invalid_output',
      false,
      true,
    ],
  ] as const)(
    'records a %s as a safe failure',
    async (_label, replies, stage, kind, outcomeUnknown, mayChargeAgain) => {
      await start([...replies]);
      const view = await runOne();
      expect(view.status).toBe('failed');
      expect(view.error).toMatchObject({
        stage,
        kind,
        outcomeUnknown,
        mayChargeAgain,
      });
      expect(view.prompt === null).toBe(stage === 'preparing_prompt');
      expect(requests).toHaveLength(replies.length);
    },
  );

  it('marks an image timeout as outcome unknown without retrying', async () => {
    await start([promptReply(), { fail: 'timeout' }], {
      OPENAI_TIMEOUT_MS: '300',
    });
    const view = await runOne();
    expect(view.error).toMatchObject({
      stage: 'generating_image',
      kind: 'timeout',
      outcomeUnknown: true,
      mayChargeAgain: true,
    });
    expect(requests).toHaveLength(2);
  });

  it('fails at saving_result as storage when the output file cannot be written', async () => {
    await start([
      promptReply(),
      await imageReply(),
      promptReply('p2'),
      await imageReply('i2'),
    ]);
    const storage = testApp.app.get<AssetStorageClient>(AssetStorageClient);
    // strictBindCallApply is off in this project, so bind() is typed any.
    const original = storage.write.bind(storage) as AssetStorageClient['write'];
    const spy = jest
      .spyOn(storage, 'write')
      .mockImplementation((folder, ...rest) =>
        folder === 'outputs'
          ? Promise.reject(new Error('disk full'))
          : original(folder, ...rest),
      );
    const view = await runOne();
    expect(view.error).toMatchObject({
      stage: 'saving_result',
      kind: 'storage',
      outcomeUnknown: false,
      mayChargeAgain: true,
    });
    expect(view.prompt).not.toBeNull();
    spy.mockRestore();
    expect((await runOne()).status).toBe('completed');
  });

  it('keeps the written output file when its database record fails', async () => {
    await start([promptReply(), await imageReply()]);
    const repository = testApp.app.get<AssetsRepository>(AssetsRepository);
    const original = repository.insert.bind(
      repository,
    ) as AssetsRepository['insert'];
    jest
      .spyOn(repository, 'insert')
      .mockImplementation((values) =>
        values.role === 'output'
          ? Promise.reject(new Error('db down'))
          : original(values),
      );
    const view = await runOne();
    expect(view.error).toMatchObject({
      stage: 'saving_result',
      kind: 'storage',
    });
    const outputs = await readdir(
      join(testApp.runtime.config.storageRoot, 'outputs'),
    );
    expect(outputs).toHaveLength(1);
    expect(
      (
        await sharp(
          join(testApp.runtime.config.storageRoot, 'outputs', outputs[0]),
        ).metadata()
      ).width,
    ).toBe(1024);
  });

  it('serves latest, the saved result and its download without provider calls', async () => {
    await start([
      promptReply(),
      await imageReply(),
      promptReply('p2'),
      { status: 500, body: apiErrorBody('server_error', 'server_error') },
    ]);
    const empty = await testApp
      .http()
      .get('/api/generations/latest')
      .expect(200);
    expect(empty.body).toEqual({ latest: null, latestSuccessful: null });
    const completed = await runOne();
    const failed = await runOne();
    const callsBefore = requests.length;

    const latest = await testApp
      .http()
      .get('/api/generations/latest')
      .expect(200);
    const latestBody = latest.body as {
      latest: GenerationView;
      latestSuccessful: GenerationView;
    };
    expect(latestBody.latest.id).toBe(failed.id);
    expect(latestBody.latestSuccessful.id).toBe(completed.id);
    expect(latestBody.latestSuccessful.output?.url).toBe(completed.output?.url);

    const download = await testApp
      .http()
      .get(`/api/generations/${completed.id}/download`)
      .buffer(true)
      .expect(200);
    expect(download.headers['content-type']).toBe('image/png');
    expect(download.headers['x-content-type-options']).toBe('nosniff');
    expect(download.headers['content-disposition']).toBe(
      `attachment; filename="${completed.output?.fileName}"`,
    );
    const metadata = await sharp(download.body as Buffer).metadata();
    expect([metadata.format, metadata.width, metadata.height]).toEqual([
      'png',
      1024,
      1280,
    ]);
    await testApp
      .http()
      .get(completed.output?.url ?? '')
      .expect(200);
    await testApp.http().get('/api/config').expect(200);

    const notDone = await testApp
      .http()
      .get(`/api/generations/${failed.id}/download`)
      .expect(409);
    expect((notDone.body as ErrorBody).error.code).toBe('not_completed');
    await testApp
      .http()
      .get(`/api/generations/${randomUUID()}/download`)
      .expect(404);
    await testApp.http().get(`/api/generations/${randomUUID()}`).expect(404);
    await testApp.http().get('/api/generations/not-an-id').expect(400);
    expect(requests).toHaveLength(callsBefore);
  });

  it('never exposes the API key, upstream text or request headers in responses or logs', async () => {
    await start([
      {
        status: 401,
        body: apiErrorBody('invalid_api_key', 'invalid_request_error'),
      },
    ]);
    const view = await runOne();
    expect(view.error).toMatchObject({ kind: 'configuration' });
    const config = await testApp.http().get('/api/config').expect(200);
    const everything = [
      ...responses,
      JSON.stringify(config.body),
      ...testApp.logger.lines,
    ].join('\n');
    for (const secret of [
      SENTINEL_API_KEY,
      FAKE_API_KEY,
      'sk-proj',
      'Upstream says',
      'Bearer',
      'authorization',
    ]) {
      expect(everything).not.toContain(secret);
    }
    expect(
      testApp.logger.lines.some((line) =>
        line.includes('Connected to database'),
      ),
    ).toBe(true);
    expect(requests[0].headers.get('authorization')).toBe(
      `Bearer ${FAKE_API_KEY}`,
    );
  });
});
