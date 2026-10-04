import type { ApiResult } from "@/lib/api/http"
import type { PostBrief, PosterLanguage } from "@/lib/post-brief"

/**
 * View-side model of one generation request, mapped field for field from the
 * API's `GET /api/generations/:id` (PRD §9.2).
 */
export type ActiveStage =
  "preparing_prompt" | "generating_image" | "saving_result"

export type GenerationStatus =
  ActiveStage | "completed" | "failed" | "interrupted"

export const ACTIVE_STAGES: readonly ActiveStage[] = [
  "preparing_prompt",
  "generating_image",
  "saving_result",
]

export function isActiveStage(status: GenerationStatus): status is ActiveStage {
  return ACTIVE_STAGES.some((stage) => stage === status)
}

/**
 * Mirrors the backend's `FailureKind`: OpenAI error kinds plus `storage`
 * (saving the result locally failed) and `unknown` as a safe catch-all.
 */
export type FailureKind =
  | "configuration"
  | "billing_or_quota"
  | "rate_limit"
  | "refused"
  | "invalid_output"
  | "timeout"
  | "network"
  | "upstream"
  | "storage"
  | "unknown"

/** Safe, user-facing failure facts. The server's message text is dropped. */
export interface GenerationFailure {
  stage: ActiveStage
  kind: FailureKind
  /** The provider may have finished (and billed) work we never received. */
  outcomeUnknown: boolean
  /** Whether this failed attempt may already have been charged. */
  mayChargeAgain: boolean
}

export interface GenerationOutput {
  url: string
  downloadUrl: string
  fileName: string
  width: number
  height: number
}

export interface GenerationSettings {
  model: string
  size: string
  quality: string | null
  format: string
}

/** `api` uses the configured OpenAI account; `fixture` is the labeled local fake. */
export type AppMode = "api" | "fixture"

export type InspirationRef = { assetId: string } | { galleryId: string }

/** Body of `POST /api/generations`; also how a saved request's inputs compare. */
export interface GenerationRequestBody {
  productAssetId: string
  inspiration: InspirationRef
  seller: {
    productName: string
    productDetails?: string
    exactText?: string
    creativeInstructions: string
    posterLanguage: PosterLanguage
  }
}

export interface Generation {
  id: string
  /** "fixture" records come from the labeled local test mode. */
  source: AppMode
  status: GenerationStatus
  /** Server timestamp (ISO 8601); the elapsed timer counts from it. */
  startedAt: string
  durationMs: number | null
  /** The final assembled prompt, read-only. Null until prepared. */
  prompt: string | null
  /** Advisory notes from prompt preparation, shown with the result. */
  conceptSummary: string | null
  warnings: readonly string[]
  settings: GenerationSettings
  output: GenerationOutput | null
  error: GenerationFailure | null
  /** The saved inputs, in request form. */
  request: GenerationRequestBody
}

export type Readiness = "ready" | "not_configured"

export interface ServerInfo {
  mode: AppMode
  readiness: Readiness
}

export interface LatestGenerations {
  latest: Generation | null
  lastSuccess: Generation | null
}

export type UploadRole = "product" | "inspiration"

export type ImageMimeType = "image/jpeg" | "image/png" | "image/webp"

/** An image the server stored. Plain data: safe to keep in session storage. */
export interface StoredAsset {
  id: string
  /** Same-origin `/api/assets/<id>`. */
  url: string
  name: string
  width: number
  height: number
  mimeType: ImageMimeType
  bytes: number
}

/** What one Generate click needs: server asset IDs and the seller's brief. */
export interface GenerationInput {
  productAssetId: string
  inspiration: InspirationRef
  brief: PostBrief
}

/** One submission: the idempotency key is reused only to resend this body. */
export interface Submission {
  key: string
  body: GenerationRequestBody
}

export interface SubmitAccepted {
  id: string
  status: GenerationStatus
}

/**
 * The only seam between the UI and the generation backend: the local API.
 * Failures come back as typed results; there is deliberately no fallback to
 * sample data when a real request fails.
 */
export interface GenerationClient {
  loadConfig(signal?: AbortSignal): Promise<ApiResult<ServerInfo>>
  loadLatest(signal?: AbortSignal): Promise<ApiResult<LatestGenerations>>
  getGeneration(id: string, signal?: AbortSignal): Promise<ApiResult<Generation>>
  submit(submission: Submission): Promise<ApiResult<SubmitAccepted>>
  uploadAsset(
    file: File,
    role: UploadRole,
    signal?: AbortSignal
  ): Promise<ApiResult<StoredAsset>>
}
