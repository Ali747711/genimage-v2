import type OpenAI from 'openai';
import type { ImagesResponse } from 'openai/resources/images';
import type { ResponseUsage } from 'openai/resources/responses/responses';

import type { PreparedPrompt } from '../dto/openai/prepared-prompt.dto';
import type { SellerInput } from '../dto/openai/seller-input.dto';
import type { OPENAI } from '../config';
import type {
  InputImage,
  SupportedImageFormat,
  SupportedImageMimeType,
} from './image.types';

export type OpenAIStage = 'prompt' | 'image';

export type OpenAIErrorKind =
  | 'configuration'
  | 'billing_or_quota'
  | 'rate_limit'
  | 'refused'
  | 'invalid_output'
  | 'timeout'
  | 'network'
  | 'upstream';

export type ImageQuality = (typeof OPENAI.IMAGE_QUALITIES)[number];

export interface ImageSize {
  readonly width: number;
  readonly height: number;
  /** Canonical `WIDTHxHEIGHT` string sent to the API. */
  readonly value: string;
}

export interface OpenAISettings {
  readonly promptModel: string;
  readonly imageModel: string;
  readonly imageSize: ImageSize;
  readonly imageQuality: ImageQuality;
  readonly timeoutMs: number;
}

/** Non-secret readiness: env names only, never values. */
export interface OpenAIReadiness {
  readonly ready: boolean;
  readonly missing: readonly string[];
  readonly invalid: readonly string[];
}

export interface OpenAISettingsResult {
  readonly settings: OpenAISettings | null;
  readonly missing: readonly string[];
  readonly invalid: readonly string[];
}

export interface OpenAIConfig {
  readonly settings: OpenAISettings | null;
  readonly apiKey: string | null;
  readonly readiness: OpenAIReadiness;
}

/** The two SDK surfaces the service uses; tests inject an SDK client backed by a fake fetch. */
export interface OpenAIClientLike {
  readonly responses: Pick<OpenAI['responses'], 'create'>;
  readonly images: Pick<OpenAI['images'], 'edit'>;
}

/** Non-secret record of every setting that shapes a generation; safe to persist. */
export interface OpenAISettingsSnapshot {
  readonly promptModel: string;
  readonly promptReasoningEffort: string;
  readonly promptMaxOutputTokens: number;
  readonly promptImageDetail: string;
  readonly imageModel: string;
  readonly imageSize: string;
  readonly imageQuality: ImageQuality;
  readonly imageOutputFormat: string;
  readonly imageBackground: string;
  readonly imageCount: number;
  readonly templateVersion: string;
  readonly sdkVersion: string;
  readonly maxRetries: number;
  readonly timeoutMs: number;
}

export interface PreparePromptParams {
  readonly productImage: InputImage;
  readonly inspirationImage: InputImage;
  readonly seller: SellerInput;
}

export interface PreparePromptResult {
  readonly prepared: PreparedPrompt;
  readonly model: string;
  readonly templateVersion: string;
  readonly requestId: string | null;
  readonly responseId: string;
  readonly usage: ResponseUsage | null;
  readonly durationMs: number;
}

export interface GenerateImageParams {
  readonly productImage: InputImage;
  readonly inspirationImage: InputImage;
  readonly finalPrompt: string;
}

export interface GeneratedImage {
  readonly bytes: Buffer;
  readonly format: SupportedImageFormat;
  readonly mimeType: SupportedImageMimeType;
  readonly width: number;
  readonly height: number;
  readonly hasAlpha: boolean;
  readonly isOpaque: boolean;
}

export interface GenerateImageResult {
  readonly image: GeneratedImage;
  readonly model: string;
  readonly requestedSize: string;
  readonly requestedFormat: string;
  readonly quality: ImageQuality;
  /** width / height of the returned image, rounded to 4 decimals. */
  readonly aspectRatio: number;
  /** False means the API returned other dimensions; the image is reported, never cropped. */
  readonly matchesRequestedSize: boolean;
  readonly matchesRequestedFormat: boolean;
  readonly requestId: string | null;
  readonly usage: ImagesResponse.Usage | null;
  readonly durationMs: number;
}

/** Serializable error shape for logs, ledgers and API responses. */
export interface SafeOpenAIError {
  readonly stage: OpenAIStage;
  readonly kind: OpenAIErrorKind;
  readonly message: string;
  readonly outcomeUnknown: boolean;
  readonly mayChargeAgain: boolean;
  readonly requestId: string | null;
  readonly httpStatus: number | null;
  readonly upstreamCode: string | null;
  readonly upstreamParam: string | null;
}
