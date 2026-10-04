import type { ActiveGenerationStatus } from '../enums/generation.enum';
import { OpenAICallError } from '../openai/errors/openai-call.error';
import type { GenerationFailure } from '../types/generation.types';
import type { OpenAIStage } from '../types/openai.types';
import { GenerationStorageError } from './errors/generation-storage.error';

/**
 * Turns anything thrown by a running generation into the safe stored failure (PRD §9.2).
 * `mayChargeAgain` keeps the backend meaning: this attempt may already have been billed.
 */

export interface FailureContext {
  /** Status the generation had when the error was thrown. */
  readonly stage: ActiveGenerationStatus;
  /** True once a provider call returned successfully (it was billed). */
  readonly billed: boolean;
}

const STAGE_BY_CALL: Readonly<Record<OpenAIStage, ActiveGenerationStatus>> = {
  prompt: 'preparing_prompt',
  image: 'generating_image',
};

export const INTERRUPTED_MESSAGE =
  'The server stopped before this request finished. The OpenAI outcome is unknown; check usage before generating again.';

export function toGenerationFailure(
  error: unknown,
  context: FailureContext,
): GenerationFailure {
  if (error instanceof OpenAICallError) {
    return {
      stage: STAGE_BY_CALL[error.stage],
      kind: error.kind,
      outcomeUnknown: error.outcomeUnknown,
      mayChargeAgain: error.mayChargeAgain || context.billed,
      message: error.message,
    };
  }
  if (error instanceof GenerationStorageError) {
    return {
      stage: context.stage,
      kind: 'storage',
      outcomeUnknown: false,
      mayChargeAgain: context.billed,
      message: error.message,
    };
  }
  return {
    stage: context.stage,
    kind: 'unknown',
    outcomeUnknown: false,
    mayChargeAgain: context.billed,
    message: 'The request failed on the server.',
  };
}

/** Startup marking: the process died mid-request, so the provider outcome is unknown. */
export function interruptedFailure(
  stage: ActiveGenerationStatus,
): GenerationFailure {
  return {
    stage,
    kind: 'unknown',
    outcomeUnknown: true,
    mayChargeAgain: true,
    message: INTERRUPTED_MESSAGE,
  };
}

/** Request ID of the failed provider call, stored next to that call's metadata. */
export function failedCallRequestId(
  error: unknown,
): { readonly stage: OpenAIStage; readonly requestId: string } | null {
  return error instanceof OpenAICallError && error.requestId
    ? { stage: error.stage, requestId: error.requestId }
    : null;
}
