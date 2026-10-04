import { randomUUID } from 'node:crypto';

import { createFakeOpenAI, type CapturedRequest } from './helpers/fake-openai';
import {
  deferred,
  type ErrorBody,
  generationBody,
  imageReply,
  promptReply,
  SELLER,
  submit,
  type SubmitBody,
  uploadAsset,
  uploadInputs,
} from './helpers/generation-helpers';
import {
  createTestApp,
  notConfiguredOpenAI,
  readyOpenAI,
  type TestApp,
  TEST_ORIGIN,
} from './helpers/test-app';
import { TestDatabase } from './helpers/test-database';

describe('POST /api/generations admission (e2e)', () => {
  let database: TestDatabase;
  let testApp: TestApp;
  let requests: CapturedRequest[];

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
    replies: Parameters<typeof createFakeOpenAI>[0],
  ): Promise<void> {
    await database.reset();
    const fake = createFakeOpenAI(replies);
    requests = fake.requests;
    testApp = await createTestApp({ openai: readyOpenAI(fake.client) });
  }

  describe('validation', () => {
    beforeEach(() => start([]));

    it.each([
      ['text/plain', 'productAssetId=1'],
      ['application/x-www-form-urlencoded', 'productAssetId=1'],
    ])('rejects a %s body with 415', async (type, payload) => {
      const response = await testApp
        .http()
        .post('/api/generations')
        .set('Origin', TEST_ORIGIN)
        .set('Idempotency-Key', randomUUID())
        .set('Content-Type', type)
        .send(payload)
        .expect(415);
      expect((response.body as ErrorBody).error.code).toBe(
        'unsupported_media_type',
      );
    });

    it('rejects malformed JSON with 400 invalid_json', async () => {
      const response = await testApp
        .http()
        .post('/api/generations')
        .set('Origin', TEST_ORIGIN)
        .set('Idempotency-Key', randomUUID())
        .set('Content-Type', 'application/json')
        .send('{"productAssetId":')
        .expect(400);
      expect((response.body as ErrorBody).error.code).toBe('invalid_json');
    });

    it.each([undefined, 'short', 'has spaces in it 1234567', 'x'.repeat(129)])(
      'requires a valid Idempotency-Key (%p)',
      async (key) => {
        const { productId, inspirationId } = await uploadInputs(testApp);
        const pending = testApp
          .http()
          .post('/api/generations')
          .set('Origin', TEST_ORIGIN);
        const response = await (
          key ? pending.set('Idempotency-Key', key) : pending
        )
          .send(generationBody(productId, { assetId: inspirationId }))
          .expect(400);
        expect((response.body as ErrorBody).error.code).toBe(
          'invalid_idempotency_key',
        );
      },
    );

    it.each([undefined, 'https://evil.example', 'null'])(
      'rejects a missing or foreign Origin (%p) with 403',
      async (origin) => {
        const pending = testApp
          .http()
          .post('/api/generations')
          .set('Idempotency-Key', randomUUID());
        const response = await (
          origin ? pending.set('Origin', origin) : pending
        )
          .send({})
          .expect(403);
        expect((response.body as ErrorBody).error.code).toBe(
          'forbidden_origin',
        );
      },
    );

    it('rejects wrong-role, unknown and malformed asset ids', async () => {
      const { productId, inspirationId } = await uploadInputs(testApp);
      const cases: [Record<string, unknown>, string][] = [
        [
          generationBody(inspirationId, { assetId: inspirationId }),
          'wrong_asset_role',
        ],
        [generationBody(productId, { assetId: productId }), 'wrong_asset_role'],
        [
          generationBody(randomUUID(), { assetId: inspirationId }),
          'unknown_asset',
        ],
        [generationBody(productId, { assetId: randomUUID() }), 'unknown_asset'],
        [
          generationBody('../../etc/passwd', { assetId: inspirationId }),
          'invalid_request',
        ],
        [
          generationBody(productId, { galleryId: 'no-such-image' }),
          'unknown_gallery_id',
        ],
        [
          generationBody(productId, {
            assetId: inspirationId,
            galleryId: 'oval-mirror',
          }),
          'invalid_request',
        ],
        [
          {
            ...generationBody(productId, { assetId: inspirationId }),
            extra: 1,
          },
          'invalid_request',
        ],
      ];
      for (const [body, code] of cases) {
        const response = await submit(testApp, body).expect(400);
        expect((response.body as ErrorBody).error.code).toBe(code);
      }
      expect(requests).toHaveLength(0);
    });

    it('rejects inputs over 20 MiB combined', async () => {
      const { productId, inspirationId } = await uploadInputs(testApp);
      await database.pool.query('update assets set byte_size = $1', [
        10 * 1024 * 1024 + 1,
      ]);
      const response = await submit(
        testApp,
        generationBody(productId, { assetId: inspirationId }),
      ).expect(400);
      expect((response.body as ErrorBody).error.code).toBe(
        'combined_too_large',
      );
    });

    it('rejects an output asset used as an input', async () => {
      const { productId } = await uploadInputs(testApp);
      await database.pool.query(
        `update assets set role = 'output', source = 'generated' where id = $1`,
        [productId],
      );
      const inspirationId = await uploadAsset(testApp, 'inspiration');
      const response = await submit(
        testApp,
        generationBody(productId, { assetId: inspirationId }),
      ).expect(400);
      expect((response.body as ErrorBody).error.code).toBe('wrong_asset_role');
    });
  });

  describe('text limits count code points (not configured app: valid input reaches 503)', () => {
    beforeEach(async () => {
      await database.reset();
      testApp = await createTestApp({ openai: notConfiguredOpenAI() });
    });

    it.each([
      ['120 Cyrillic letters', 'Ж'.repeat(120), 503],
      ['121 Cyrillic letters', 'Ж'.repeat(121), 400],
      ['120 emoji (240 UTF-16 units)', '😀'.repeat(120), 503],
      ['121 emoji', '😀'.repeat(121), 400],
      ['whitespace only', '   ', 400],
    ])('productName with %s → %i', async (_label, productName, status) => {
      const { productId, inspirationId } = await uploadInputs(testApp);
      const response = await submit(
        testApp,
        generationBody(
          productId,
          { assetId: inspirationId },
          { ...SELLER, productName },
        ),
      ).expect(status);
      const code = (response.body as ErrorBody).error.code;
      expect(code).toBe(status === 503 ? 'not_configured' : 'invalid_request');
    });

    it('still serves config, uploads and reads while not configured', async () => {
      const config = await testApp.http().get('/api/config').expect(200);
      expect(config.body).toMatchObject({
        readiness: 'not_configured',
        mode: 'api',
      });
      const { productId } = await uploadInputs(testApp);
      await testApp.http().get(`/api/assets/${productId}`).expect(200);
      const latest = await testApp
        .http()
        .get('/api/generations/latest')
        .expect(200);
      expect(latest.body).toEqual({ latest: null, latestSuccessful: null });
    });
  });

  describe('idempotency and the single active slot', () => {
    it('replays the same key with the same input and rejects changed input', async () => {
      const hold = deferred();
      await start([
        async () => {
          await hold.promise;
          return promptReply();
        },
        await imageReply(),
      ]);
      const { productId, inspirationId } = await uploadInputs(testApp);
      const body = generationBody(productId, { assetId: inspirationId });
      const key = randomUUID();
      const first = await submit(testApp, body, key).expect(202);
      const replay = await submit(testApp, body, key).expect(200);
      expect(replay.body).toEqual({
        id: (first.body as SubmitBody).id,
        status: 'preparing_prompt',
      });
      const changed = await submit(
        testApp,
        generationBody(
          productId,
          { assetId: inspirationId },
          { ...SELLER, exactText: 'Other' },
        ),
        key,
      ).expect(409);
      expect((changed.body as ErrorBody).error.code).toBe(
        'idempotency_conflict',
      );
      hold.resolve();
      await testApp.runner.whenIdle();
      const after = await submit(testApp, body, key).expect(200);
      expect(after.body).toEqual({
        id: (first.body as SubmitBody).id,
        status: 'completed',
      });
      expect(requests).toHaveLength(2);
    });

    it('treats an omitted optional field like an empty one for the fingerprint', async () => {
      await start([promptReply(), await imageReply()]);
      const { productId, inspirationId } = await uploadInputs(testApp);
      const key = randomUUID();
      const withEmpty = { ...SELLER, productDetails: '' };
      const withoutField = {
        productName: SELLER.productName,
        exactText: SELLER.exactText,
        creativeInstructions: SELLER.creativeInstructions,
        posterLanguage: SELLER.posterLanguage,
      };
      await submit(
        testApp,
        generationBody(productId, { assetId: inspirationId }, withEmpty),
        key,
      ).expect(202);
      await submit(
        testApp,
        generationBody(productId, { assetId: inspirationId }, withoutField),
        key,
      ).expect(200);
    });

    it('answers busy (409) while a generation runs, then admits after it ends', async () => {
      const hold = deferred();
      await start([
        async () => {
          await hold.promise;
          return promptReply();
        },
        await imageReply(),
        promptReply('req_prompt_2'),
        await imageReply('req_image_2'),
      ]);
      const { productId, inspirationId } = await uploadInputs(testApp);
      const body = generationBody(productId, { assetId: inspirationId });
      await submit(testApp, body).expect(202);
      const busy = await submit(testApp, body).expect(409);
      expect((busy.body as ErrorBody).error.code).toBe('busy');
      hold.resolve();
      await testApp.runner.whenIdle();
      await submit(testApp, body).expect(202);
      await testApp.runner.whenIdle();
      expect(requests).toHaveLength(4);
    });

    it('admits exactly one of two concurrent submissions with different keys', async () => {
      await start([promptReply(), await imageReply()]);
      const { productId, inspirationId } = await uploadInputs(testApp);
      const body = generationBody(productId, { assetId: inspirationId });
      const responses = await Promise.all([
        submit(testApp, body),
        submit(testApp, body),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([
        202, 409,
      ]);
      await testApp.runner.whenIdle();
      const rows = await database.pool.query('select id from generations');
      expect(rows.rowCount).toBe(1);
      expect(requests).toHaveLength(2);
    });

    it('returns the same request for two concurrent submissions with the same key', async () => {
      await start([promptReply(), await imageReply()]);
      const { productId, inspirationId } = await uploadInputs(testApp);
      const body = generationBody(productId, { assetId: inspirationId });
      const key = randomUUID();
      const responses = await Promise.all([
        submit(testApp, body, key),
        submit(testApp, body, key),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([
        200, 202,
      ]);
      const ids = responses.map((response) => (response.body as SubmitBody).id);
      expect(new Set(ids).size).toBe(1);
    });

    it('enforces one active generation in the database as well', async () => {
      await start([]);
      const { productId, inspirationId } = await uploadInputs(testApp);
      const insert = (key: string) =>
        database.pool.query(
          `insert into generations (id, idempotency_key, input_fingerprint, product_asset_id,
             inspiration_asset_id, seller_input, settings, source, status)
           values ($1, $2, 'fp', $3, $4, '{}', '{}', 'api', 'generating_image')`,
          [randomUUID(), key, productId, inspirationId],
        );
      await insert(randomUUID());
      await expect(insert(randomUUID())).rejects.toMatchObject({
        code: '23505',
        constraint: 'generations_single_active_uq',
      });
      const busy = await submit(
        testApp,
        generationBody(productId, { assetId: inspirationId }),
      ).expect(409);
      expect((busy.body as ErrorBody).error.code).toBe('busy');
      expect(requests).toHaveLength(0);
    });
  });

  it('returns 503 when OpenAI is not configured, after validation and idempotency', async () => {
    await database.reset();
    testApp = await createTestApp({ openai: notConfiguredOpenAI() });
    const { productId, inspirationId } = await uploadInputs(testApp);
    const response = await submit(
      testApp,
      generationBody(productId, { galleryId: 'oval-mirror' }),
    ).expect(503);
    expect((response.body as ErrorBody).error.code).toBe('not_configured');
    const invalid = await submit(
      testApp,
      generationBody(productId, { assetId: productId }),
    ).expect(400);
    expect((invalid.body as ErrorBody).error.code).toBe('wrong_asset_role');
    expect(inspirationId).toBeDefined();
  });
});
