import sharp from 'sharp';

import { FixtureOpenAIClient } from '../src/fixture/fixture-openai.client';
import { fixtureOpenAIConfig } from '../src/fixture/fixture.runtime';
import type { GenerationView } from '../src/libs/types/generation.types';
import {
  generationBody,
  SELLER,
  submit,
  type SubmitBody,
  uploadInputs,
} from './helpers/generation-helpers';
import { createTestApp, type TestApp } from './helpers/test-app';
import { TestDatabase } from './helpers/test-database';

describe('Fixture mode (e2e)', () => {
  let database: TestDatabase;
  let testApp: TestApp;

  beforeAll(async () => {
    database = await TestDatabase.open();
  });

  beforeEach(async () => {
    await database.reset();
    testApp = await createTestApp({
      mode: 'fixture',
      openai: {
        config: fixtureOpenAIConfig(),
        client: new FixtureOpenAIClient({
          promptMs: 0,
          imageMs: 0,
          timeoutMs: 0,
        }),
      },
    });
  });

  afterEach(async () => {
    await testApp.close();
  });

  afterAll(async () => {
    await database.close();
  });

  async function run(creativeInstructions: string): Promise<GenerationView> {
    const { productId } = await uploadInputs(testApp);
    const accepted = await submit(
      testApp,
      generationBody(
        productId,
        { galleryId: 'perfume-roses' },
        { ...SELLER, creativeInstructions },
      ),
    ).expect(202);
    await testApp.runner.whenIdle();
    const id = (accepted.body as SubmitBody).id;
    return (await testApp.http().get(`/api/generations/${id}`).expect(200))
      .body as GenerationView;
  }

  it('reports fixture mode and completes with a labeled 1024×1280 PNG through the real service', async () => {
    const config = await testApp.http().get('/api/config').expect(200);
    expect(config.body).toMatchObject({ mode: 'fixture', readiness: 'ready' });

    const view = await run('Pink mirror scene');
    expect(view).toMatchObject({
      source: 'fixture',
      status: 'completed',
      settings: {
        model: 'fixture-image-model',
        size: '1024x1280',
        format: 'png',
      },
      output: { width: 1024, height: 1280 },
    });
    expect(view.prompt).toMatch(/^FIXTURE PROMPT/);
    expect(view.prompt).toContain(SELLER.exactText);
    const download = await testApp
      .http()
      .get(view.output?.downloadUrl ?? '')
      .buffer(true)
      .expect(200);
    const metadata = await sharp(download.body as Buffer).metadata();
    expect([metadata.format, metadata.width, metadata.height]).toEqual([
      'png',
      1024,
      1280,
    ]);
  });

  it.each([
    ['[fixture:refused]', 'preparing_prompt', 'refused', false],
    ['[fixture:billing]', 'generating_image', 'billing_or_quota', false],
    ['[fixture:timeout]', 'generating_image', 'timeout', true],
  ])(
    'scenario %s fails at %s as %s',
    async (marker, stage, kind, outcomeUnknown) => {
      const view = await run(`Scene ${marker}`);
      expect(view.status).toBe('failed');
      expect(view.error).toMatchObject({ stage, kind, outcomeUnknown });
    },
  );
});
