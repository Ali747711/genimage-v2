import { Logger } from '@nestjs/common';

import {
  apiErrorBody,
  createFakeOpenAI,
  FAKE_BASE_URL,
  fakeImageBody,
  type FakeReply,
} from '../../test/helpers/fake-openai';
import { makeInputImages, makePng } from '../../test/helpers/test-images';
import { OpenAICallError } from '../libs/openai/errors/openai-call.error';
import { loadOpenAIConfig } from '../libs/openai/openai-config';
import { OpenAIService } from './openai.service';

const config = loadOpenAIConfig({
  OPENAI_API_KEY: 'sk-test-not-a-real-key',
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
  OPENAI_IMAGE_SIZE: '1024x1280',
  OPENAI_IMAGE_QUALITY: 'high',
  OPENAI_TIMEOUT_MS: '200',
});

const FINAL_PROMPT = 'Create a 4:5 ad.\n<<<EXACT_COPY\nSale 20%\nEXACT_COPY>>>';

async function pngB64(width: number, height: number): Promise<string> {
  return (await makePng({ width, height })).toString('base64');
}

async function run(
  replies: FakeReply[],
  finalPrompt = FINAL_PROMPT,
  maxRetries = 0,
) {
  const { client, requests } = createFakeOpenAI(replies, { maxRetries });
  const service = new OpenAIService(config, client);
  const { product, inspiration } = await makeInputImages();
  const call = service.generateImage({
    productImage: product,
    inspirationImage: inspiration,
    finalPrompt,
  });
  return { call, requests, product, inspiration };
}

async function failure(call: Promise<unknown>): Promise<OpenAICallError> {
  const error: unknown = await call.then(
    () => null,
    (e: unknown) => e,
  );
  if (!(error instanceof OpenAICallError)) {
    throw new Error('expected OpenAICallError');
  }
  return error;
}

async function fileBytes(entry: FormDataEntryValue): Promise<Buffer> {
  if (typeof entry === 'string') {
    throw new Error('expected a file part');
  }
  return Buffer.from(await entry.arrayBuffer());
}

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('OpenAIService.generateImage', () => {
  it('sends one images.edit call with [product, inspiration] and fixed settings', async () => {
    const b64 = await pngB64(1024, 1280);
    const { call, requests, product, inspiration } = await run([
      { status: 200, body: fakeImageBody(b64), requestId: 'req_img_1' },
    ]);
    await call;
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe(`${FAKE_BASE_URL}/images/edits`);
    const form = requests[0].form;
    if (!form) {
      throw new Error('expected multipart body');
    }
    const images = form.getAll('image[]');
    expect(images).toHaveLength(2);
    expect((await fileBytes(images[0])).equals(product.bytes)).toBe(true);
    expect((await fileBytes(images[1])).equals(inspiration.bytes)).toBe(true);
    expect(
      Object.fromEntries(
        [
          'model',
          'prompt',
          'size',
          'quality',
          'n',
          'background',
          'output_format',
        ].map((key) => [key, form.get(key)]),
      ),
    ).toEqual({
      model: 'gpt-image-2.5-sunburst',
      prompt: FINAL_PROMPT,
      size: '1024x1280',
      quality: 'high',
      n: '1',
      background: 'opaque',
      output_format: 'png',
    });
  });

  it('decodes and validates the returned PNG', async () => {
    const b64 = await pngB64(1024, 1280);
    const { call } = await run([
      { status: 200, body: fakeImageBody(b64), requestId: 'req_img_1' },
    ]);
    const result = await call;
    expect(result.image.bytes.equals(Buffer.from(b64, 'base64'))).toBe(true);
    expect(result).toMatchObject({
      image: {
        format: 'png',
        mimeType: 'image/png',
        width: 1024,
        height: 1280,
      },
      model: 'gpt-image-2.5-sunburst',
      requestedSize: '1024x1280',
      requestedFormat: 'png',
      quality: 'high',
      aspectRatio: 0.8,
      matchesRequestedSize: true,
      matchesRequestedFormat: true,
      requestId: 'req_img_1',
      usage: expect.objectContaining({ total_tokens: 4900 }) as unknown,
    });
  });

  it('reports a size mismatch instead of fixing it', async () => {
    const { call } = await run([
      { status: 200, body: fakeImageBody(await pngB64(1024, 1024)) },
    ]);
    const result = await call;
    expect(result.matchesRequestedSize).toBe(false);
    expect(result.aspectRatio).toBe(1);
    expect(result.image.width).toBe(1024);
  });

  it.each([
    ['no image data', fakeImageBody(null)],
    ['non-image base64', fakeImageBody(Buffer.from('nope').toString('base64'))],
  ])('fails %s as invalid_output', async (_label, body) => {
    const { call } = await run([{ status: 200, body, requestId: 'req_img_2' }]);
    expect(await failure(call)).toMatchObject({
      stage: 'image',
      kind: 'invalid_output',
      requestId: 'req_img_2',
      mayChargeAgain: true,
    });
  });

  it('maps a moderation block to refused', async () => {
    const { call } = await run([
      {
        status: 400,
        body: apiErrorBody('moderation_blocked', 'image_generation_user_error'),
        requestId: 'req_img_3',
      },
    ]);
    expect(await failure(call)).toMatchObject({
      stage: 'image',
      kind: 'refused',
      requestId: 'req_img_3',
    });
  });

  it('maps a timeout to an unknown outcome', async () => {
    const { call } = await run([{ fail: 'timeout' }]);
    expect(await failure(call)).toMatchObject({
      stage: 'image',
      kind: 'timeout',
      outcomeUnknown: true,
      mayChargeAgain: true,
    });
  });

  it('maps a connection failure to network', async () => {
    const { call } = await run([{ fail: 'connection' }]);
    expect(await failure(call)).toMatchObject({
      kind: 'network',
      outcomeUnknown: true,
    });
  });

  it('never retries, even if the client default allows retries', async () => {
    const { call, requests } = await run(
      [
        { status: 503, body: apiErrorBody(null, 'server_error') },
        { status: 200, body: {} },
      ],
      FINAL_PROMPT,
      2,
    );
    expect((await failure(call)).kind).toBe('upstream');
    expect(requests).toHaveLength(1);
  });

  it.each([
    ['blank', '  \n '],
    ['too long', 'a'.repeat(32_001)],
  ])('rejects a %s final prompt without a request', async (_label, prompt) => {
    const { call, requests } = await run([], prompt);
    expect((await failure(call)).kind).toBe('configuration');
    expect(requests).toHaveLength(0);
  });
});
