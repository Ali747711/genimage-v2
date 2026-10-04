import { toFile } from 'openai';
import { VERSION } from 'openai/version';

import { makeInputImages } from '../../../test/helpers/test-images';
import type { SellerInput } from '../dto/openai/seller-input.dto';
import type { OpenAISettings } from '../types/openai.types';
import {
  buildImageEditRequest,
  buildPromptRequest,
  buildSettingsSnapshot,
  toDataUrl,
} from './openai-requests';
import {
  PROMPT_INSTRUCTIONS,
  PROMPT_TEMPLATE_VERSION,
} from './prompt-contract';

const settings: OpenAISettings = {
  promptModel: 'gpt-6-luna',
  imageModel: 'gpt-image-2.5-sunburst',
  imageSize: { width: 1024, height: 1280, value: '1024x1280' },
  imageQuality: 'high',
  timeoutMs: 300_000,
};

const seller: SellerInput = {
  productName: 'Rose Eau de Parfum',
  exactText: 'Rose Eau de Parfum\n20% chegirma',
  creativeInstructions: 'Mirror concept',
  posterLanguage: 'uz',
};

describe('buildPromptRequest', () => {
  it('sends instructions, labeled images (product first) and the brief', async () => {
    const { product, inspiration } = await makeInputImages();
    const body = buildPromptRequest(settings.promptModel, {
      productImage: product,
      inspirationImage: inspiration,
      seller,
    });

    expect(body.model).toBe('gpt-6-luna');
    expect(body.instructions).toBe(PROMPT_INSTRUCTIONS);
    expect(body.store).toBe(false);
    expect(body.reasoning).toEqual({ effort: 'medium' });
    expect(body.max_output_tokens).toBe(16_000);
    expect(body).not.toHaveProperty('stream');

    const input = body.input as { role: string; content: { type: string }[] }[];
    expect(input).toHaveLength(1);
    expect(input[0].role).toBe('user');
    expect(input[0].content.map((part) => part.type)).toEqual([
      'input_text',
      'input_image',
      'input_text',
      'input_image',
      'input_text',
    ]);
    expect(input[0].content[0]).toMatchObject({
      text: expect.stringMatching(/^Image 1 .*product reference/i) as unknown,
    });
    expect(input[0].content[1]).toEqual({
      type: 'input_image',
      image_url: toDataUrl(product),
      detail: 'high',
    });
    expect(input[0].content[2]).toMatchObject({
      text: expect.stringMatching(
        /^Image 2 .*inspiration reference/i,
      ) as unknown,
    });
    expect(input[0].content[3]).toEqual({
      type: 'input_image',
      image_url: toDataUrl(inspiration),
      detail: 'high',
    });
    expect(input[0].content[4]).toMatchObject({
      text: expect.stringContaining('Rose Eau de Parfum') as unknown,
    });
  });

  it('requests strict structured output without length keywords', async () => {
    const { product, inspiration } = await makeInputImages();
    const body = buildPromptRequest(settings.promptModel, {
      productImage: product,
      inspirationImage: inspiration,
      seller,
    });
    const format = body.text?.format as {
      type: string;
      name: string;
      strict: boolean;
      schema: Record<string, unknown>;
    };
    expect(format.type).toBe('json_schema');
    expect(format.name).toBe('prepared_prompt');
    expect(format.strict).toBe(true);
    expect(format.schema).toMatchObject({
      type: 'object',
      required: ['generationPrompt', 'conceptSummary', 'warnings'],
      additionalProperties: false,
    });
    expect(JSON.stringify(format.schema)).not.toMatch(/minLength|maxLength/);
  });
});

describe('toDataUrl', () => {
  it('encodes the original bytes with their MIME type', async () => {
    const { product } = await makeInputImages();
    expect(toDataUrl(product)).toBe(
      `data:image/png;base64,${product.bytes.toString('base64')}`,
    );
  });
});

describe('buildImageEditRequest', () => {
  it('orders images [product, inspiration] and pins every output setting', async () => {
    const { product, inspiration } = await makeInputImages();
    const files = [
      await toFile(product.bytes, product.filename, { type: product.mimeType }),
      await toFile(inspiration.bytes, inspiration.filename, {
        type: inspiration.mimeType,
      }),
    ] as const;
    const body = buildImageEditRequest(settings, files, 'final prompt');
    expect(body).toEqual({
      model: 'gpt-image-2.5-sunburst',
      image: [files[0], files[1]],
      prompt: 'final prompt',
      size: '1024x1280',
      quality: 'high',
      n: 1,
      background: 'opaque',
      output_format: 'png',
    });
  });
});

describe('buildSettingsSnapshot', () => {
  it('records models, image settings, versions, retries and timeout', () => {
    expect(buildSettingsSnapshot(settings)).toEqual({
      promptModel: 'gpt-6-luna',
      promptReasoningEffort: 'medium',
      promptMaxOutputTokens: 16_000,
      promptImageDetail: 'high',
      imageModel: 'gpt-image-2.5-sunburst',
      imageSize: '1024x1280',
      imageQuality: 'high',
      imageOutputFormat: 'png',
      imageBackground: 'opaque',
      imageCount: 1,
      templateVersion: PROMPT_TEMPLATE_VERSION,
      sdkVersion: VERSION,
      maxRetries: 0,
      timeoutMs: 300_000,
    });
  });
});
