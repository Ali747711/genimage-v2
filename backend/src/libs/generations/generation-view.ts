import { toAssetView, toSupportedMimeType } from '../assets/asset-view';
import type { SellerInput } from '../dto/openai/seller-input.dto';
import type { AssetRole } from '../enums/asset.enum';
import type { AppMode, GenerationStatus } from '../enums/generation.enum';
import { downloadFileName } from '../storage/file-names';
import type {
  GenerationFailure,
  GenerationOutputView,
  GenerationView,
} from '../types/generation.types';
import type { OpenAISettingsSnapshot } from '../types/openai.types';

/** Builds the public generation shape from stored rows (structural types keep this DB-free). */

export interface ViewAsset {
  readonly id: string;
  readonly role: AssetRole;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly byteSize: number;
  readonly galleryId: string | null;
}

export interface ViewGeneration {
  readonly id: string;
  readonly source: AppMode;
  readonly status: GenerationStatus;
  readonly productAssetId: string;
  readonly inspirationAssetId: string;
  readonly outputAssetId: string | null;
  readonly sellerInput: SellerInput;
  readonly finalPrompt: string | null;
  readonly conceptSummary: string | null;
  readonly warnings: string[] | null;
  readonly settings: OpenAISettingsSnapshot;
  readonly error: GenerationFailure | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly startedAt: Date;
  readonly completedAt: Date | null;
  readonly durationMs: number | null;
}

export function generationAssetIds(generation: ViewGeneration): string[] {
  return [
    generation.productAssetId,
    generation.inspirationAssetId,
    ...(generation.outputAssetId ? [generation.outputAssetId] : []),
  ];
}

function requireAsset(
  assets: ReadonlyMap<string, ViewAsset>,
  id: string,
): ViewAsset {
  const asset = assets.get(id);
  if (!asset) {
    throw new Error('A generation references a missing asset.');
  }
  return asset;
}

/** Only completed generations expose an output; download is completed-only too. */
function toOutputView(
  generation: ViewGeneration,
  assets: ReadonlyMap<string, ViewAsset>,
): GenerationOutputView | null {
  if (generation.status !== 'completed' || !generation.outputAssetId) {
    return null;
  }
  const output = requireAsset(assets, generation.outputAssetId);
  return {
    url: `/api/assets/${output.id}`,
    downloadUrl: `/api/generations/${generation.id}/download`,
    fileName: downloadFileName(
      generation.id,
      generation.completedAt ?? generation.updatedAt,
      toSupportedMimeType(output.mimeType),
    ),
    width: output.width,
    height: output.height,
  };
}

export function toGenerationView(
  generation: ViewGeneration,
  assets: ReadonlyMap<string, ViewAsset>,
): GenerationView {
  const inspiration = requireAsset(assets, generation.inspirationAssetId);
  const { settings } = generation;
  return {
    id: generation.id,
    source: generation.source,
    status: generation.status,
    createdAt: generation.createdAt.toISOString(),
    startedAt: generation.startedAt.toISOString(),
    updatedAt: generation.updatedAt.toISOString(),
    completedAt: generation.completedAt?.toISOString() ?? null,
    durationMs: generation.durationMs,
    inputs: {
      product: toAssetView(requireAsset(assets, generation.productAssetId)),
      inspiration: {
        ...toAssetView(inspiration),
        galleryId: inspiration.galleryId,
      },
      seller: generation.sellerInput,
    },
    prompt: generation.finalPrompt,
    conceptSummary: generation.conceptSummary,
    warnings: generation.warnings ?? [],
    settings: {
      model: settings.imageModel,
      size: settings.imageSize,
      quality: settings.imageQuality,
      format: settings.imageOutputFormat,
    },
    output: toOutputView(generation, assets),
    error: generation.error,
  };
}
