import { randomUUID } from 'node:crypto';

import type { FakeReply } from './fake-openai';
import { fakeImageBody, fakeResponseBody } from './fake-openai';
import { type TestApp, TEST_ORIGIN } from './test-app';
import { makeJpeg, makeOutputPng, makePng } from './test-images';

/** Shared inputs and replies for generation e2e tests. No reply ever reaches OpenAI. */

export const SELLER = {
  productName: 'Rose Eau de Parfum',
  productDetails: '50 ml, pink glass bottle',
  exactText: 'Rose Eau de Parfum\n20% chegirma',
  creativeInstructions: 'Adapt the mirror composition with soft pink light.',
  posterLanguage: 'uz',
} as const;

export const PREPARED = {
  generationPrompt:
    'Create a complete 4:5 vertical Instagram advertisement for Rose Eau de Parfum using image 1 (product reference) and image 2 (inspiration reference). Copy line 1 leads at the top.',
  conceptSummary: 'A pink mirror scene adapted to the bottle.',
  warnings: ['The product image is small.'],
};

export interface ErrorBody {
  error: { code: string; message: string; fields?: { field: string }[] };
}

export interface SubmitBody {
  id: string;
  status: string;
}

export function promptReply(requestId = 'req_prompt_1'): FakeReply {
  return {
    status: 200,
    body: fakeResponseBody(JSON.stringify(PREPARED)),
    requestId,
  };
}

export async function imageReply(
  requestId = 'req_image_1',
): Promise<FakeReply> {
  const png = await makeOutputPng();
  return {
    status: 200,
    body: fakeImageBody(png.toString('base64')),
    requestId,
  };
}

export async function uploadAsset(
  testApp: TestApp,
  role: 'product' | 'inspiration',
  bytes?: Buffer,
): Promise<string> {
  const image =
    bytes ??
    (role === 'product'
      ? await makePng({ width: 32, height: 40, alpha: true })
      : await makeJpeg({ width: 40, height: 50 }));
  const response = await testApp
    .http()
    .post('/api/assets')
    .set('Origin', TEST_ORIGIN)
    .field('role', role)
    .attach('file', image, 'image.bin')
    .expect(201);
  return (response.body as { id: string }).id;
}

export async function uploadInputs(
  testApp: TestApp,
): Promise<{ productId: string; inspirationId: string }> {
  return {
    productId: await uploadAsset(testApp, 'product'),
    inspirationId: await uploadAsset(testApp, 'inspiration'),
  };
}

export function generationBody(
  productId: string,
  inspiration: { assetId: string } | { galleryId: string },
  seller: Record<string, unknown> = SELLER,
): Record<string, unknown> {
  return { productAssetId: productId, inspiration, seller };
}

export function submit(
  testApp: TestApp,
  body: unknown,
  key: string = randomUUID(),
) {
  return testApp
    .http()
    .post('/api/generations')
    .set('Origin', TEST_ORIGIN)
    .set('Idempotency-Key', key)
    .send(body as object);
}

/** A promise plus its resolver, to hold a fake provider reply open. */
export function deferred<T = void>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
