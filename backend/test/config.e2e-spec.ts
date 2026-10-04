import { createFakeOpenAI } from './helpers/fake-openai';
import type { ErrorBody } from './helpers/generation-helpers';
import {
  createTestApp,
  readyOpenAI,
  SENTINEL_API_KEY,
  type TestApp,
  TEST_ORIGIN,
} from './helpers/test-app';
import { TestDatabase } from './helpers/test-database';

describe('GET /api/config and the error envelope (e2e)', () => {
  let database: TestDatabase;
  let testApp: TestApp;

  beforeAll(async () => {
    database = await TestDatabase.open();
    await database.reset();
    testApp = await createTestApp({
      openai: readyOpenAI(createFakeOpenAI([]).client),
    });
  });

  afterAll(async () => {
    await testApp.close();
    await database.close();
  });

  it('returns non-secret readiness, limits, format, languages and gallery metadata', async () => {
    const response = await testApp.http().get('/api/config').expect(200);
    expect(response.body).toEqual({
      readiness: 'ready',
      mode: 'api',
      limits: {
        maxFileBytes: 10_485_760,
        maxCombinedBytes: 20_971_520,
        maxPixels: 30_000_000,
        acceptedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        textUnit: 'code_points',
        text: {
          productName: 120,
          productDetails: 1500,
          exactText: 400,
          creativeInstructions: 1500,
        },
      },
      output: { width: 1024, height: 1280, aspectRatio: '4:5', format: 'png' },
      languages: ['uz', 'ru'],
      gallery: [
        { id: 'perfume-roses', width: 1122, height: 1402 },
        { id: 'beauty-flat-lay', width: 564, height: 705 },
        { id: 'oval-mirror', width: 563, height: 704 },
        { id: 'diagonal-bottle', width: 736, height: 981 },
        { id: 'circular-benefits', width: 564, height: 705 },
        { id: 'plinth-lineup', width: 736, height: 1104 },
        { id: 'fruit-cutting', width: 564, height: 752 },
        { id: 'stacked-cups', width: 564, height: 752 },
      ],
    });
    const text = JSON.stringify(response.body);
    expect(text).not.toContain(SENTINEL_API_KEY);
    expect(text).not.toMatch(/OPENAI|gpt-test|DATABASE/);
  });

  it('uses the JSON envelope for unknown routes and does not advertise Express', async () => {
    const get = await testApp.http().get('/api/nope').expect(404);
    expect((get.body as ErrorBody).error).toEqual({
      code: 'not_found',
      message: 'Not found.',
    });
    expect(get.headers['x-powered-by']).toBeUndefined();
    const post = await testApp
      .http()
      .post('/api/nope')
      .set('Origin', TEST_ORIGIN)
      .send({})
      .expect(404);
    expect((post.body as ErrorBody).error.code).toBe('not_found');
    await testApp.http().get('/').expect(404);
  });

  it('sends no CORS headers', async () => {
    const response = await testApp
      .http()
      .get('/api/config')
      .set('Origin', 'https://evil.example');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
