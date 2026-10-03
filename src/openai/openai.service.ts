import { Inject, Injectable, Logger } from '@nestjs/common';
import { toFile, type Uploadable } from 'openai';
import type { ImagesResponse } from 'openai/resources/images';

import { INPUT_IMAGE_LIMITS, OPENAI } from '../libs/config';
import { inspectImage } from '../libs/image/image-inspection';
import { toOpenAICallError, toOutputError } from '../libs/openai/error-mapping';
import { OpenAICallError } from '../libs/openai/errors/openai-call.error';
import {
  buildImageEditRequest,
  buildPromptRequest,
} from '../libs/openai/openai-requests';
import { PROMPT_TEMPLATE_VERSION } from '../libs/openai/prompt-contract';
import { readPreparedPrompt } from '../libs/openai/prompt-response';
import type { ImageInspection, InputImage } from '../libs/types/image.types';
import type {
  GenerateImageParams,
  GenerateImageResult,
  OpenAIClientLike,
  OpenAIConfig,
  OpenAIReadiness,
  OpenAISettings,
  OpenAIStage,
  PreparePromptParams,
  PreparePromptResult,
} from '../libs/types/openai.types';
import { OPENAI_CLIENT, OPENAI_CONFIG } from './openai.client';

interface ReadyContext {
  readonly settings: OpenAISettings;
  readonly client: OpenAIClientLike;
}

interface CallMeta {
  readonly requestId: string | null;
  readonly usage: ImagesResponse.Usage | null;
  readonly durationMs: number;
}

/**
 * The two OpenAI calls of one generation, kept separate so a caller can persist the
 * final prompt between them. Each method makes at most one request and never retries.
 * Constructible without Nest DI: `new OpenAIService(config, client)`.
 */
@Injectable()
export class OpenAIService {
  private readonly logger = new Logger(OpenAIService.name);

  constructor(
    @Inject(OPENAI_CONFIG) private readonly config: OpenAIConfig,
    @Inject(OPENAI_CLIENT) private readonly client: OpenAIClientLike | null,
  ) {}

  getReadiness(): OpenAIReadiness {
    return this.config.readiness;
  }

  /** One Responses call → validated { generationPrompt, conceptSummary, warnings }. */
  async preparePrompt(
    params: PreparePromptParams,
  ): Promise<PreparePromptResult> {
    const { settings, client } = this.requireReady('prompt');
    const body = buildPromptRequest(settings.promptModel, params);
    const startedAt = Date.now();
    const { data, request_id } = await this.dispatch('prompt', () =>
      client.responses
        .create(body, this.requestOptions(settings))
        .withResponse(),
    );
    const durationMs = Date.now() - startedAt;
    const requestId = request_id ?? null;
    const check = readPreparedPrompt(data);
    if (!check.ok) {
      throw this.logged(
        toOutputError('prompt', check.kind, check.reason, requestId),
      );
    }
    return {
      prepared: check.prepared,
      model: settings.promptModel,
      templateVersion: PROMPT_TEMPLATE_VERSION,
      requestId,
      responseId: data.id,
      usage: data.usage ?? null,
      durationMs,
    };
  }

  /** One images.edit call with [product, inspiration]; the output is decoded, never altered. */
  async generateImage(
    params: GenerateImageParams,
  ): Promise<GenerateImageResult> {
    const { settings, client } = this.requireReady('image');
    this.assertFinalPrompt(params.finalPrompt);
    const files = [
      await toUploadable(params.productImage),
      await toUploadable(params.inspirationImage),
    ] as const;
    const body = buildImageEditRequest(settings, files, params.finalPrompt);
    const startedAt = Date.now();
    const { data, request_id } = await this.dispatch('image', () =>
      client.images.edit(body, this.requestOptions(settings)).withResponse(),
    );
    const meta: CallMeta = {
      requestId: request_id ?? null,
      usage: data.usage ?? null,
      durationMs: Date.now() - startedAt,
    };
    const decoded = await this.decodeImage(data, meta.requestId);
    return describeImage(settings, decoded.bytes, decoded.inspection, meta);
  }

  private requireReady(stage: OpenAIStage): ReadyContext {
    const { settings } = this.config;
    if (!this.config.readiness.ready || !settings || !this.client) {
      throw new OpenAICallError({
        stage,
        kind: 'configuration',
        message: 'OpenAI is not configured; generation is disabled.',
        outcomeUnknown: false,
        mayChargeAgain: false,
      });
    }
    return { settings, client: this.client };
  }

  private requestOptions(settings: OpenAISettings) {
    return { maxRetries: OPENAI.MAX_RETRIES, timeout: settings.timeoutMs };
  }

  private async dispatch<T>(
    stage: OpenAIStage,
    call: () => Promise<T>,
  ): Promise<T> {
    try {
      return await call();
    } catch (error) {
      throw this.logged(toOpenAICallError(error, stage));
    }
  }

  private assertFinalPrompt(finalPrompt: string): void {
    const length = finalPrompt.length;
    if (
      finalPrompt.trim().length === 0 ||
      length > OPENAI.IMAGE_PROMPT_MAX_CHARS
    ) {
      throw new OpenAICallError({
        stage: 'image',
        kind: 'configuration',
        message: `Image generation refused locally: the final prompt is empty or over ${OPENAI.IMAGE_PROMPT_MAX_CHARS} characters.`,
        outcomeUnknown: false,
        mayChargeAgain: true,
      });
    }
  }

  private async decodeImage(
    data: ImagesResponse,
    requestId: string | null,
  ): Promise<{ bytes: Buffer; inspection: ImageInspection }> {
    const b64 = data.data?.[0]?.b64_json;
    if (!b64) {
      throw this.logged(
        toOutputError(
          'image',
          'invalid_output',
          'the response contained no image data.',
          requestId,
        ),
      );
    }
    const bytes = Buffer.from(b64, 'base64');
    try {
      return {
        bytes,
        inspection: await inspectImage(bytes, INPUT_IMAGE_LIMITS.MAX_PIXELS),
      };
    } catch {
      throw this.logged(
        toOutputError(
          'image',
          'invalid_output',
          'the returned image could not be decoded.',
          requestId,
        ),
      );
    }
  }

  private logged(error: OpenAICallError): OpenAICallError {
    this.logger.warn(
      `OpenAI ${error.stage} call failed: kind=${error.kind} status=${error.httpStatus ?? '-'} requestId=${error.requestId ?? '-'}`,
    );
    return error;
  }
}

function toUploadable(image: InputImage): Promise<Uploadable> {
  return toFile(image.bytes, image.filename, { type: image.mimeType });
}

function describeImage(
  settings: OpenAISettings,
  bytes: Buffer,
  inspection: ImageInspection,
  meta: CallMeta,
): GenerateImageResult {
  const { width, height, format } = inspection;
  return {
    image: {
      bytes,
      format,
      mimeType: inspection.mimeType,
      width,
      height,
      hasAlpha: inspection.hasAlpha,
      isOpaque: inspection.isOpaque,
    },
    model: settings.imageModel,
    requestedSize: settings.imageSize.value,
    requestedFormat: OPENAI.IMAGE_OUTPUT_FORMAT,
    quality: settings.imageQuality,
    aspectRatio: Math.round((width / height) * 10_000) / 10_000,
    matchesRequestedSize:
      width === settings.imageSize.width &&
      height === settings.imageSize.height,
    matchesRequestedFormat: format === OPENAI.IMAGE_OUTPUT_FORMAT,
    ...meta,
  };
}
