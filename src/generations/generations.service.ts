import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { APP_RUNTIME } from '../app.tokens';
import { AssetsService } from '../assets/assets.service';
import type {
  AssetRecord,
  GenerationRecord,
  NewGenerationRecord,
} from '../database/schema';
import { SerialLock } from '../libs/concurrency/serial-lock';
import { INPUT_IMAGE_LIMITS } from '../libs/config';
import { uniqueViolation } from '../libs/database/pg-errors';
import {
  type CreateGenerationInput,
  CreateGenerationSchema,
} from '../libs/dto/generations/create-generation.dto';
import type { UploadRole } from '../libs/enums/asset.enum';
import {
  generationAssetIds,
  toGenerationView,
} from '../libs/generations/generation-view';
import { fingerprintGenerationInput } from '../libs/generations/input-fingerprint';
import { ApiError } from '../libs/http/errors/api.error';
import {
  assertJsonContentType,
  invalidRequest,
  parseIdempotencyKey,
} from '../libs/http/request-checks';
import { buildSettingsSnapshot } from '../libs/openai/openai-requests';
import { downloadFileName } from '../libs/storage/file-names';
import type { AppRuntime } from '../libs/types/app.types';
import type { AssetFile } from '../libs/types/asset.types';
import type {
  GenerationView,
  LatestGenerationsView,
  SubmitGenerationRequest,
  SubmitGenerationResult,
} from '../libs/types/generation.types';
import type { OpenAISettingsSnapshot } from '../libs/types/openai.types';
import { OpenAIService } from '../openai/openai.service';
import { GenerationRunnerService } from './generation-runner.service';
import { GenerationsRepository } from './generations.repository';

interface ValidatedInputs {
  readonly product: AssetRecord;
  /** Uploaded inspiration asset, or null when a gallery pick is resolved at admission. */
  readonly inspiration: AssetRecord | null;
  readonly galleryId: string | null;
}

const BUSY_MESSAGE =
  'Another generation is running. Wait for it to finish, then try again.';

function busy(): ApiError {
  return new ApiError(409, 'busy', BUSY_MESSAGE);
}

/**
 * Submission and reads (PRD §9.2). Order for POST: validate → idempotent replay or 409 →
 * readiness (503) → busy (409) → persist → 202 → the runner starts after the response.
 * Admission is serialized in process and backed by a single-active unique index.
 */
@Injectable()
export class GenerationsService implements OnModuleInit {
  private readonly logger = new Logger(GenerationsService.name);
  private readonly admission = new SerialLock();

  constructor(
    @Inject(APP_RUNTIME) private readonly runtime: AppRuntime,
    private readonly repository: GenerationsRepository,
    private readonly assets: AssetsService,
    private readonly openai: OpenAIService,
    private readonly runner: GenerationRunnerService,
  ) {}

  /** Work lost by a previous process is marked interrupted; provider calls are never replayed. */
  async onModuleInit(): Promise<void> {
    const count = await this.repository.interruptActive(new Date());
    if (count > 0) {
      this.logger.warn(
        `Marked ${count} unfinished generation(s) as interrupted`,
      );
    }
  }

  async submit(
    request: SubmitGenerationRequest,
  ): Promise<SubmitGenerationResult> {
    assertJsonContentType(request.contentType);
    const key = parseIdempotencyKey(request.idempotencyKey);
    const input = this.parseInput(request.body);
    const inputs = await this.validateInputs(input);
    const fingerprint = fingerprintGenerationInput(input);
    return this.admission.run(() =>
      this.admit(key, fingerprint, input, inputs),
    );
  }

  async getView(id: string): Promise<GenerationView> {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new ApiError(404, 'not_found', 'Generation not found.');
    }
    return this.toView(record);
  }

  async getLatest(): Promise<LatestGenerationsView> {
    const [latest, latestSuccessful] = await Promise.all([
      this.repository.findLatest(),
      this.repository.findLatestCompleted(),
    ]);
    return {
      latest: latest ? await this.toView(latest) : null,
      latestSuccessful: latestSuccessful
        ? await this.toView(latestSuccessful)
        : null,
    };
  }

  /** The saved output only; never a provider call. */
  async getDownload(id: string): Promise<AssetFile> {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new ApiError(404, 'not_found', 'Generation not found.');
    }
    if (record.status !== 'completed' || !record.outputAssetId) {
      throw new ApiError(
        409,
        'not_completed',
        'This generation has no finished image to download.',
      );
    }
    const file = await this.assets.getFile(record.outputAssetId);
    const completedAt = record.completedAt ?? record.updatedAt;
    return {
      ...file,
      fileName: downloadFileName(record.id, completedAt, file.mimeType),
    };
  }

  private parseInput(body: unknown): CreateGenerationInput {
    const parsed = CreateGenerationSchema.safeParse(body);
    if (!parsed.success) {
      throw invalidRequest(parsed.error, 'Check the generation inputs.');
    }
    return parsed.data;
  }

  private async validateInputs(
    input: CreateGenerationInput,
  ): Promise<ValidatedInputs> {
    const product = await this.requireInputAsset(
      input.productAssetId,
      'product',
      'productAssetId',
    );
    if ('galleryId' in input.inspiration) {
      const entry = this.assets.findGalleryEntry(input.inspiration.galleryId);
      if (!entry) {
        throw new ApiError(
          400,
          'unknown_gallery_id',
          'Unknown gallery image.',
          [
            {
              field: 'inspiration.galleryId',
              message: 'Unknown gallery image',
            },
          ],
        );
      }
      this.assertCombinedSize(product.byteSize + entry.byteSize);
      return { product, inspiration: null, galleryId: entry.id };
    }
    const inspiration = await this.requireInputAsset(
      input.inspiration.assetId,
      'inspiration',
      'inspiration.assetId',
    );
    this.assertCombinedSize(product.byteSize + inspiration.byteSize);
    return { product, inspiration, galleryId: null };
  }

  private async requireInputAsset(
    id: string,
    role: UploadRole,
    field: string,
  ): Promise<AssetRecord> {
    const asset = await this.assets.findAsset(id);
    if (!asset) {
      throw new ApiError(
        400,
        'unknown_asset',
        'An image was not found. Upload it again.',
        [{ field, message: 'Unknown image' }],
      );
    }
    if (asset.role !== role) {
      throw new ApiError(
        400,
        'wrong_asset_role',
        `This image was not uploaded as the ${role} image.`,
        [{ field, message: `Expected a ${role} image` }],
      );
    }
    return asset;
  }

  private assertCombinedSize(totalBytes: number): void {
    if (totalBytes > INPUT_IMAGE_LIMITS.MAX_COMBINED_BYTES) {
      throw new ApiError(
        400,
        'combined_too_large',
        'Images must be 20 MiB or smaller combined.',
      );
    }
  }

  private async admit(
    key: string,
    fingerprint: string,
    input: CreateGenerationInput,
    inputs: ValidatedInputs,
  ): Promise<SubmitGenerationResult> {
    const existing = await this.repository.findByIdempotencyKey(key);
    if (existing) {
      return this.replay(existing, fingerprint);
    }
    const settings = this.readySettings();
    if (this.runner.isBusy() || (await this.repository.findActive())) {
      throw busy();
    }
    const inspiration =
      inputs.inspiration ??
      (await this.assets.resolveGalleryAsset(inputs.galleryId ?? ''));
    const now = new Date();
    const record = await this.insertOrReplay(
      {
        id: randomUUID(),
        idempotencyKey: key,
        inputFingerprint: fingerprint,
        productAssetId: inputs.product.id,
        inspirationAssetId: inspiration.id,
        sellerInput: input.seller,
        settings,
        source: this.runtime.mode,
        status: 'preparing_prompt',
        createdAt: now,
        updatedAt: now,
        startedAt: now,
      },
      fingerprint,
    );
    if (!record.created) {
      return record.result;
    }
    this.runner.start(record.result.body.id);
    return record.result;
  }

  private replay(
    existing: GenerationRecord,
    fingerprint: string,
  ): SubmitGenerationResult {
    if (existing.inputFingerprint !== fingerprint) {
      throw new ApiError(
        409,
        'idempotency_conflict',
        'This Idempotency-Key was already used with different inputs.',
      );
    }
    return {
      created: false,
      body: { id: existing.id, status: existing.status },
    };
  }

  private readySettings(): OpenAISettingsSnapshot {
    const { settings } = this.runtime.openai.config;
    if (!this.openai.getReadiness().ready || !settings) {
      throw new ApiError(
        503,
        'not_configured',
        'Generation is not configured on this server.',
      );
    }
    return buildSettingsSnapshot(settings);
  }

  /** The unique indexes back the in-process checks (another process, or a key race). */
  private async insertOrReplay(
    values: NewGenerationRecord,
    fingerprint: string,
  ): Promise<{ created: boolean; result: SubmitGenerationResult }> {
    try {
      const row = await this.repository.insert(values);
      return {
        created: true,
        result: { created: true, body: { id: row.id, status: row.status } },
      };
    } catch (error) {
      const constraint = uniqueViolation(error);
      if (constraint === 'generations_single_active_uq') {
        throw busy();
      }
      if (constraint === 'generations_idempotency_key_uq') {
        const existing = await this.repository.findByIdempotencyKey(
          values.idempotencyKey,
        );
        if (existing) {
          return { created: false, result: this.replay(existing, fingerprint) };
        }
      }
      throw error;
    }
  }

  private async toView(record: GenerationRecord): Promise<GenerationView> {
    const assets = await this.assets.findAssets(generationAssetIds(record));
    return toGenerationView(
      record,
      new Map(assets.map((asset) => [asset.id, asset])),
    );
  }
}
