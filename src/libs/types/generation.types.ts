import type { SellerInput } from '../dto/openai/seller-input.dto';
import type {
  ActiveGenerationStatus,
  AppMode,
  FailureKind,
  GenerationStatus,
} from '../enums/generation.enum';
import type { AssetView } from './asset.types';

/** Safe failure stored on a generation and shown to the user (PRD §9.2). */
export interface GenerationFailure {
  readonly stage: ActiveGenerationStatus;
  readonly kind: FailureKind;
  /** The provider may have finished (and billed) work we never received. */
  readonly outcomeUnknown: boolean;
  /** This failed attempt may already have been billed. */
  readonly mayChargeAgain: boolean;
  readonly message?: string;
}

export interface GenerationSettingsView {
  readonly model: string;
  readonly size: string;
  readonly quality: string | null;
  readonly format: string;
}

export interface GenerationOutputView {
  readonly url: string;
  readonly downloadUrl: string;
  readonly fileName: string;
  readonly width: number;
  readonly height: number;
}

export interface GenerationInputsView {
  readonly product: AssetView;
  readonly inspiration: AssetView & { readonly galleryId: string | null };
  readonly seller: SellerInput;
}

/**
 * GET /api/generations/:id. The fields id, source, status, startedAt, durationMs, prompt,
 * settings, output and error map 1:1 onto the frontend `Generation` type.
 */
export interface GenerationView {
  readonly id: string;
  readonly source: AppMode;
  readonly status: GenerationStatus;
  readonly createdAt: string;
  readonly startedAt: string;
  readonly updatedAt: string;
  readonly completedAt: string | null;
  readonly durationMs: number | null;
  readonly inputs: GenerationInputsView;
  /** Final assembled prompt sent to the image model; null until prepared. */
  readonly prompt: string | null;
  readonly conceptSummary: string | null;
  readonly warnings: readonly string[];
  readonly settings: GenerationSettingsView;
  readonly output: GenerationOutputView | null;
  readonly error: GenerationFailure | null;
}

export interface LatestGenerationsView {
  readonly latest: GenerationView | null;
  readonly latestSuccessful: GenerationView | null;
}

export interface SubmitGenerationResponse {
  readonly id: string;
  readonly status: GenerationStatus;
}

/** `created` decides 202 (new request) versus 200 (idempotent replay). */
export interface SubmitGenerationResult {
  readonly created: boolean;
  readonly body: SubmitGenerationResponse;
}

export interface SubmitGenerationRequest {
  readonly contentType: string | undefined;
  readonly idempotencyKey: string | undefined;
  readonly body: unknown;
}
