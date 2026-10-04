/**
 * Generation vocabularies (PRD §9.2). Values are the wire and database format and match
 * frontend/src/lib/generation/types.ts.
 */

export const ACTIVE_GENERATION_STATUSES = [
  'preparing_prompt',
  'generating_image',
  'saving_result',
] as const;

export type ActiveGenerationStatus =
  (typeof ACTIVE_GENERATION_STATUSES)[number];

export const GENERATION_STATUSES = [
  ...ACTIVE_GENERATION_STATUSES,
  'completed',
  'failed',
  'interrupted',
] as const;

export type GenerationStatus = (typeof GENERATION_STATUSES)[number];

/** `api` uses the configured OpenAI account; `fixture` is the labeled local fake. */
export const APP_MODES = ['api', 'fixture'] as const;

export type AppMode = (typeof APP_MODES)[number];

/** OpenAIErrorKind plus `storage` (local save failed) and `unknown`. */
export const FAILURE_KINDS = [
  'configuration',
  'billing_or_quota',
  'rate_limit',
  'refused',
  'invalid_output',
  'timeout',
  'network',
  'upstream',
  'storage',
  'unknown',
] as const;

export type FailureKind = (typeof FAILURE_KINDS)[number];

export function isActiveGenerationStatus(
  status: GenerationStatus,
): status is ActiveGenerationStatus {
  return (ACTIVE_GENERATION_STATUSES as readonly string[]).includes(status);
}
