import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { applyMigrations } from '../src/database/database-migrations';
import { WrongDatabaseError } from '../src/libs/database/errors/wrong-database.error';
import { INTERRUPTED_MESSAGE } from '../src/libs/generations/generation-failure';
import type { GenerationView } from '../src/libs/types/generation.types';
import { createFakeOpenAI } from './helpers/fake-openai';
import {
  generationBody,
  imageReply,
  promptReply,
  submit,
  uploadInputs,
} from './helpers/generation-helpers';
import { createTestApp, readyOpenAI } from './helpers/test-app';
import { assertTestDatabase, TestDatabase } from './helpers/test-database';

describe('Startup recovery (e2e)', () => {
  let database: TestDatabase;
  let storageRoot: string;

  beforeAll(async () => {
    database = await TestDatabase.open();
  });

  beforeEach(async () => {
    await database.reset();
    storageRoot = await mkdtemp(join(tmpdir(), 'genimage-v2-e2e-'));
  });

  afterEach(async () => {
    await rm(storageRoot, { recursive: true, force: true });
  });

  afterAll(async () => {
    await database.close();
  });

  it('marks unfinished generations interrupted at boot and never replays provider calls', async () => {
    const first = createFakeOpenAI([]);
    const before = await createTestApp({
      openai: readyOpenAI(first.client),
      storageRoot,
    });
    const { productId, inspirationId } = await uploadInputs(before);
    const id = randomUUID();
    await database.pool.query(
      `insert into generations (id, idempotency_key, input_fingerprint, product_asset_id,
         inspiration_asset_id, seller_input, settings, source, status, final_prompt, started_at)
       values ($1, $2, 'fp', $3, $4, $5, $6, 'api', 'generating_image', 'saved prompt',
         now() - interval '5 seconds')`,
      [
        id,
        randomUUID(),
        productId,
        inspirationId,
        JSON.stringify({
          productName: 'P',
          creativeInstructions: 'C',
          posterLanguage: 'uz',
        }),
        JSON.stringify({
          imageModel: 'm',
          imageSize: '1024x1280',
          imageQuality: 'high',
          imageOutputFormat: 'png',
        }),
      ],
    );
    await before.close({ keepStorage: true });

    const second = createFakeOpenAI([promptReply(), await imageReply()]);
    const after = await createTestApp({
      openai: readyOpenAI(second.client),
      storageRoot,
    });
    try {
      const view = (
        await after.http().get(`/api/generations/${id}`).expect(200)
      ).body as GenerationView;
      expect(view).toMatchObject({
        status: 'interrupted',
        prompt: 'saved prompt',
        error: {
          stage: 'generating_image',
          kind: 'unknown',
          outcomeUnknown: true,
          mayChargeAgain: true,
          message: INTERRUPTED_MESSAGE,
        },
      });
      expect(view.completedAt).not.toBeNull();
      expect(view.durationMs).toBeGreaterThanOrEqual(5000);
      expect(first.requests).toHaveLength(0);
      expect(second.requests).toHaveLength(0);
      expect(
        after.logger.lines.some((line) => line.includes('Marked 1 unfinished')),
      ).toBe(true);

      await submit(
        after,
        generationBody(productId, { assetId: inspirationId }),
      ).expect(202);
      await after.runner.whenIdle();
      expect(second.requests).toHaveLength(2);
    } finally {
      await after.close({ keepStorage: true });
    }
  });

  it('refuses to migrate or test against a database with another name', async () => {
    await expect(
      applyMigrations(database.url, { expectedDatabase: 'genimage_v2' }),
    ).rejects.toBeInstanceOf(WrongDatabaseError);
    const otherDatabase = {
      query: () => Promise.resolve({ rows: [{ name: 'genimage_v2' }] }),
    } as unknown as Parameters<typeof assertTestDatabase>[0];
    await expect(assertTestDatabase(otherDatabase)).rejects.toThrow(
      'Refusing to run tests against "genimage_v2"',
    );
  });
});
