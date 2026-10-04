import { Injectable, Logger } from '@nestjs/common';

import { AssetsService } from '../assets/assets.service';
import type { GenerationRecord } from '../database/schema';
import { describeDbError } from '../libs/database/pg-errors';
import type { ActiveGenerationStatus } from '../libs/enums/generation.enum';
import { GenerationStorageError } from '../libs/generations/errors/generation-storage.error';
import {
  failedCallRequestId,
  toGenerationFailure,
} from '../libs/generations/generation-failure';
import { OpenAICallError } from '../libs/openai/errors/openai-call.error';
import { assembleFinalPrompt } from '../libs/openai/prompt-contract';
import type { InputImage } from '../libs/types/image.types';
import { OpenAIService } from '../openai/openai.service';
import {
  type GenerationPatch,
  GenerationsRepository,
} from './generations.repository';

/** What the task has achieved so far; written again on failure so nothing billed is lost. */
interface Progress {
  stage: ActiveGenerationStatus;
  billed: boolean;
  saved: GenerationPatch;
}

function elapsedMs(startedAt: Date, now: Date): number {
  return Math.max(0, now.getTime() - startedAt.getTime());
}

/**
 * Runs one admitted generation inside this process (PRD §9.1): prompt call → persist the
 * final prompt → image call → save the output → completed. One task at a time, no queue,
 * no retries, no hidden regeneration. The slot is released on every outcome.
 */
@Injectable()
export class GenerationRunnerService {
  private readonly logger = new Logger(GenerationRunnerService.name);
  private activeId: string | null = null;
  private current: Promise<void> = Promise.resolve();

  constructor(
    private readonly repository: GenerationsRepository,
    private readonly assets: AssetsService,
    private readonly openai: OpenAIService,
  ) {}

  isBusy(): boolean {
    return this.activeId !== null;
  }

  /** Claims the slot synchronously; the task starts after the 202 response is written. */
  start(id: string): void {
    this.activeId = id;
    this.current = new Promise<void>((resolve) => setImmediate(resolve))
      .then(() => this.execute(id))
      .catch((error: unknown) =>
        this.logger.error(
          `Generation ${id} task stopped: ${describeDbError(error)}`,
        ),
      )
      .finally(() => {
        this.activeId = null;
      });
  }

  /** Resolves when the current task has finished (used by tests). */
  whenIdle(): Promise<void> {
    return this.current;
  }

  private async execute(id: string): Promise<void> {
    const generation = await this.repository.findById(id);
    if (!generation) {
      throw new Error('Admitted generation not found');
    }
    const progress: Progress = {
      stage: 'preparing_prompt',
      billed: false,
      saved: {},
    };
    try {
      await this.runStages(generation, progress);
      this.logger.log(`Generation ${id} completed`);
    } catch (error) {
      await this.recordFailure(generation, error, progress);
    }
  }

  private async runStages(
    generation: GenerationRecord,
    progress: Progress,
  ): Promise<void> {
    const { id, sellerInput: seller } = generation;
    const [productImage, inspirationImage] = await this.local(
      'The saved input images could not be read.',
      () => this.loadInputs(generation),
    );
    const prompt = await this.openai.preparePrompt({
      productImage,
      inspirationImage,
      seller,
    });
    progress.billed = true;
    const finalPrompt = assembleFinalPrompt(
      prompt.prepared.generationPrompt,
      seller.exactText,
      seller.posterLanguage,
    );
    progress.saved = {
      generationPrompt: prompt.prepared.generationPrompt,
      conceptSummary: prompt.prepared.conceptSummary,
      warnings: prompt.prepared.warnings,
      finalPrompt,
      promptRequestId: prompt.requestId,
      promptResponseId: prompt.responseId,
      promptUsage: prompt.usage,
      promptDurationMs: prompt.durationMs,
    };
    // PRD §6: the final prompt is persisted before the image call is dispatched.
    await this.local('The prepared prompt could not be saved.', () =>
      this.repository.update(id, {
        ...progress.saved,
        status: 'generating_image',
      }),
    );
    progress.stage = 'generating_image';
    const result = await this.openai.generateImage({
      productImage,
      inspirationImage,
      finalPrompt,
    });
    progress.stage = 'saving_result';
    progress.saved = {
      ...progress.saved,
      imageRequestId: result.requestId,
      imageUsage: result.usage,
      imageDurationMs: result.durationMs,
    };
    await this.local('The image result could not be recorded.', () =>
      this.repository.update(id, {
        ...progress.saved,
        status: 'saving_result',
      }),
    );
    const output = await this.local(
      'The generated image could not be saved.',
      () => this.assets.saveGeneratedOutput(result.image),
    );
    progress.saved = { ...progress.saved, outputAssetId: output.id };
    const now = new Date();
    await this.local('The finished result could not be recorded.', () =>
      this.repository.update(id, {
        ...progress.saved,
        status: 'completed',
        completedAt: now,
        durationMs: elapsedMs(generation.startedAt, now),
      }),
    );
  }

  private async loadInputs(
    generation: GenerationRecord,
  ): Promise<[InputImage, InputImage]> {
    const assets = await this.assets.findAssets([
      generation.productAssetId,
      generation.inspirationAssetId,
    ]);
    const byId = new Map(assets.map((asset) => [asset.id, asset]));
    const product = byId.get(generation.productAssetId);
    const inspiration = byId.get(generation.inspirationAssetId);
    if (!product || !inspiration) {
      throw new Error('Input asset record missing');
    }
    return Promise.all([
      this.assets.readInputImage(product),
      this.assets.readInputImage(inspiration),
    ]);
  }

  /** Local disk/database steps fail as `storage`; provider errors pass through untouched. */
  private async local<T>(message: string, step: () => Promise<T>): Promise<T> {
    try {
      return await step();
    } catch (error) {
      if (error instanceof OpenAICallError) {
        throw error;
      }
      this.logger.error(`${message} (${describeDbError(error)})`);
      throw new GenerationStorageError(message, { cause: error });
    }
  }

  private async recordFailure(
    generation: GenerationRecord,
    error: unknown,
    progress: Progress,
  ): Promise<void> {
    const failure = toGenerationFailure(error, progress);
    const failedCall = failedCallRequestId(error);
    const now = new Date();
    try {
      await this.repository.update(generation.id, {
        ...progress.saved,
        ...(failedCall?.stage === 'prompt'
          ? { promptRequestId: failedCall.requestId }
          : {}),
        ...(failedCall?.stage === 'image'
          ? { imageRequestId: failedCall.requestId }
          : {}),
        status: 'failed',
        error: failure,
        completedAt: now,
        durationMs: elapsedMs(generation.startedAt, now),
      });
      this.logger.warn(
        `Generation ${generation.id} failed at ${failure.stage}: kind=${failure.kind} outcomeUnknown=${failure.outcomeUnknown}`,
      );
    } catch (recordError) {
      this.logger.error(
        `Generation ${generation.id} failed (${failure.kind}) and the failure was not recorded: ${describeDbError(recordError)}`,
      );
    }
  }
}
