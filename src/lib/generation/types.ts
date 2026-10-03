import type { GallerySelection, LocalImage } from "@/hooks/use-image-slot"
import type { PostBrief } from "@/lib/post-brief"

/**
 * View-side model of one generation request, mirroring PRD §9.2 so the T4 API
 * client can map `GET /api/generations/:id` onto it field for field.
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
 * Mirrors the backend's `OpenAIErrorKind`, plus `storage` (saving the result
 * locally failed, T3) and `unknown` as a safe catch-all.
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

/** Safe, user-facing failure facts; never raw provider messages. */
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

export interface Generation {
  id: string
  /** "fixture" records are layout samples and must always be labeled. */
  source: "fixture" | "api"
  status: GenerationStatus
  /** Server timestamp (ISO 8601); the elapsed timer counts from it. */
  startedAt: string
  durationMs: number | null
  /** The final assembled prompt, read-only. Null until prepared. */
  prompt: string | null
  settings: GenerationSettings
  output: GenerationOutput | null
  error: GenerationFailure | null
}

/** Why a submit was refused before any request was created. */
export type SubmitRefusal = "busy" | "not_configured"

export type Readiness = "ready" | "not_configured"

export type InspirationInput =
  { source: "upload"; image: LocalImage } | GallerySelection

/** Everything one request needs; T4 uploads the files and sends asset IDs. */
export interface GenerationInput {
  product: LocalImage
  inspiration: InspirationInput
  brief: PostBrief
}

export type GenerationEvent =
  | { type: "update"; generation: Generation }
  | { type: "refused"; reason: SubmitRefusal }

/**
 * The only seam between the UI and a generation backend. T1b ships the
 * fixture driver; T4 replaces it with the API client (POST, then poll about
 * every 2 s while active). A failed real request must surface as a failed
 * generation or refusal — never by falling back to the fixture driver.
 */
export interface GenerationClient {
  readonly mode: "fixture" | "api"
  readonly readiness: Readiness
  /** Submits one request; returns a function that stops listening. */
  start(
    input: GenerationInput,
    onEvent: (event: GenerationEvent) => void
  ): () => void
}
