import type { Uploadable } from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { ImageEditParamsNonStreaming } from 'openai/resources/images';
import type { ResponseCreateParamsNonStreaming } from 'openai/resources/responses/responses';
import { VERSION } from 'openai/version';

import { OPENAI } from '../config';
import { PreparedPromptOutputSchema } from '../dto/openai/prepared-prompt.dto';
import type { InputImage } from '../types/image.types';
import type {
  OpenAISettings,
  OpenAISettingsSnapshot,
  PreparePromptParams,
} from '../types/openai.types';
import {
  buildSellerBrief,
  INSPIRATION_IMAGE_LABEL,
  PRODUCT_IMAGE_LABEL,
  PROMPT_INSTRUCTIONS,
  PROMPT_TEMPLATE_VERSION,
} from './prompt-contract';

/** Pure builders for the two provider requests, shared by the service and the dry run. */

export function toDataUrl(image: InputImage): string {
  return `data:${image.mimeType};base64,${image.bytes.toString('base64')}`;
}

/** One Responses call: server instructions + labeled images (product first) + seller brief. */
export function buildPromptRequest(
  model: string,
  params: PreparePromptParams,
): ResponseCreateParamsNonStreaming {
  return {
    model,
    instructions: PROMPT_INSTRUCTIONS,
    input: [
      {
        role: 'user',
        content: [
          { type: 'input_text', text: PRODUCT_IMAGE_LABEL },
          {
            type: 'input_image',
            image_url: toDataUrl(params.productImage),
            detail: OPENAI.PROMPT_IMAGE_DETAIL,
          },
          { type: 'input_text', text: INSPIRATION_IMAGE_LABEL },
          {
            type: 'input_image',
            image_url: toDataUrl(params.inspirationImage),
            detail: OPENAI.PROMPT_IMAGE_DETAIL,
          },
          { type: 'input_text', text: buildSellerBrief(params.seller) },
        ],
      },
    ],
    text: {
      format: zodTextFormat(
        PreparedPromptOutputSchema,
        OPENAI.STRUCTURED_OUTPUT_NAME,
      ),
    },
    reasoning: { effort: OPENAI.PROMPT_REASONING_EFFORT },
    max_output_tokens: OPENAI.PROMPT_MAX_OUTPUT_TOKENS,
    store: false,
  };
}

/** One images.edit call; `files` must be [product, inspiration] in that order. */
export function buildImageEditRequest(
  settings: OpenAISettings,
  files: readonly [Uploadable, Uploadable],
  finalPrompt: string,
): ImageEditParamsNonStreaming {
  return {
    model: settings.imageModel,
    image: [files[0], files[1]],
    prompt: finalPrompt,
    size: settings.imageSize.value,
    quality: settings.imageQuality,
    n: OPENAI.IMAGE_COUNT,
    background: OPENAI.IMAGE_BACKGROUND,
    output_format: OPENAI.IMAGE_OUTPUT_FORMAT,
  };
}

export function buildSettingsSnapshot(
  settings: OpenAISettings,
): OpenAISettingsSnapshot {
  return {
    promptModel: settings.promptModel,
    promptReasoningEffort: OPENAI.PROMPT_REASONING_EFFORT,
    promptMaxOutputTokens: OPENAI.PROMPT_MAX_OUTPUT_TOKENS,
    promptImageDetail: OPENAI.PROMPT_IMAGE_DETAIL,
    imageModel: settings.imageModel,
    imageSize: settings.imageSize.value,
    imageQuality: settings.imageQuality,
    imageOutputFormat: OPENAI.IMAGE_OUTPUT_FORMAT,
    imageBackground: OPENAI.IMAGE_BACKGROUND,
    imageCount: OPENAI.IMAGE_COUNT,
    templateVersion: PROMPT_TEMPLATE_VERSION,
    sdkVersion: VERSION,
    maxRetries: OPENAI.MAX_RETRIES,
    timeoutMs: settings.timeoutMs,
  };
}
