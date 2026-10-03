import { Logger } from '@nestjs/common';

import {
  apiErrorBody,
  createFakeOpenAI,
  FAKE_BASE_URL,
  fakeResponseBody,
  type FakeReply,
} from '../../test/helpers/fake-openai';
import { makeInputImages } from '../../test/helpers/test-images';
import type { SellerInput } from '../libs/dto/openai/seller-input.dto';
import { OpenAICallError } from '../libs/openai/errors/openai-call.error';
import { loadOpenAIConfig } from '../libs/openai/openai-config';
import { PROMPT_TEMPLATE_VERSION } from '../libs/openai/prompt-contract';
import type { OpenAIConfig } from '../libs/types/openai.types';
import { OpenAIService } from './openai.service';

const config: OpenAIConfig = loadOpenAIConfig({
  OPENAI_API_KEY: 'sk-test-not-a-real-key',
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
  OPENAI_TIMEOUT_MS: '200',
});

const seller: SellerInput = {
  productName: 'Rose Eau de Parfum',
  exactText: 'Rose Eau de Parfum\n20% chegirma',
  creativeInstructions: 'Mirror concept',
  posterLanguage: 'uz',
};

const prepared = {
  generationPrompt: 'Create a complete 4:5 Instagram advertisement ...',
  conceptSummary: 'Perfume reflected in a mirror.',
  warnings: ['Exact copy mixes Uzbek and English.'],
};

const okReply: FakeReply = {
  status: 200,
  body: fakeResponseBody(JSON.stringify(prepared)),
  requestId: 'req_prompt_1',
};

async function run(replies: FakeReply[], maxRetries = 0) {
  const { client, requests } = createFakeOpenAI(replies, { maxRetries });
  const service = new OpenAIService(config, client);
  const { product, inspiration } = await makeInputImages();
  const call = service.preparePrompt({
    productImage: product,
    inspirationImage: inspiration,
    seller,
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

beforeEach(() => {
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('OpenAIService.preparePrompt', () => {
  it('makes one Responses call with both images, product first', async () => {
    const { call, requests, product, inspiration } = await run([okReply]);
    await call;
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('POST');
    expect(requests[0].url).toBe(`${FAKE_BASE_URL}/responses`);

    const body = requests[0].json as {
      model: string;
      input: { content: { type: string; image_url?: string }[] }[];
      text: { format: { type: string; strict: boolean } };
    };
    expect(body.model).toBe('gpt-6-luna');
    const images = body.input[0].content.filter(
      (p) => p.type === 'input_image',
    );
    expect(images.map((p) => p.image_url)).toEqual([
      `data:image/png;base64,${product.bytes.toString('base64')}`,
      `data:image/jpeg;base64,${inspiration.bytes.toString('base64')}`,
    ]);
    expect(body.text.format).toMatchObject({
      type: 'json_schema',
      strict: true,
    });
  });

  it('returns the parsed prompt with request metadata', async () => {
    const { call } = await run([okReply]);
    const result = await call;
    expect(result).toEqual({
      prepared,
      model: 'gpt-6-luna',
      templateVersion: PROMPT_TEMPLATE_VERSION,
      requestId: 'req_prompt_1',
      responseId: 'resp_fake_1',
      usage: expect.objectContaining({ total_tokens: 1800 }) as unknown,
      durationMs: expect.any(Number) as unknown,
    });
  });

  it('never retries, even if the client default allows retries', async () => {
    const { call, requests } = await run(
      [
        { status: 500, body: apiErrorBody(null, 'server_error') },
        okReply,
        okReply,
      ],
      2,
    );
    const error = await failure(call);
    expect(error.kind).toBe('upstream');
    expect(requests).toHaveLength(1);
  });

  it.each([
    ['not JSON', 'Sure! Here is a prompt', 'invalid_output'],
    [
      'schema violation',
      JSON.stringify({ generationPrompt: 'x' }),
      'invalid_output',
    ],
  ])('fails %s with a typed error', async (_label, text, kind) => {
    const { call } = await run([
      { status: 200, body: fakeResponseBody(text), requestId: 'req_bad' },
    ]);
    const error = await failure(call);
    expect(error).toMatchObject({
      stage: 'prompt',
      kind,
      requestId: 'req_bad',
      outcomeUnknown: false,
      mayChargeAgain: true,
    });
  });

  it('fails truncated output', async () => {
    const { call } = await run([
      {
        status: 200,
        body: fakeResponseBody('{"generationPrompt":"Cre', {
          status: 'incomplete',
          incompleteReason: 'max_output_tokens',
        }),
      },
    ]);
    expect((await failure(call)).kind).toBe('invalid_output');
  });

  it('fails a refusal', async () => {
    const { call } = await run([
      {
        status: 200,
        body: fakeResponseBody('', {
          content: [{ type: 'refusal', refusal: 'No.' }],
        }),
      },
    ]);
    expect((await failure(call)).kind).toBe('refused');
  });

  it('maps insufficient quota', async () => {
    const { call } = await run([
      {
        status: 429,
        body: apiErrorBody('insufficient_quota', 'insufficient_quota'),
      },
    ]);
    expect(await failure(call)).toMatchObject({
      kind: 'billing_or_quota',
      mayChargeAgain: false,
    });
  });

  it('maps a timeout to an unknown outcome', async () => {
    const { call } = await run([{ fail: 'timeout' }]);
    expect(await failure(call)).toMatchObject({
      kind: 'timeout',
      outcomeUnknown: true,
    });
  });

  it('refuses without a request when not configured', async () => {
    const service = new OpenAIService(loadOpenAIConfig({}), null);
    const { product, inspiration } = await makeInputImages();
    const error = await failure(
      service.preparePrompt({
        productImage: product,
        inspirationImage: inspiration,
        seller,
      }),
    );
    expect(error).toMatchObject({ kind: 'configuration', stage: 'prompt' });
    expect(service.getReadiness().ready).toBe(false);
  });
});
