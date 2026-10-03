import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from 'openai';

import type { OpenAIErrorKind, OpenAIStage } from '../types/openai.types';
import { OpenAICallError } from './errors/openai-call.error';

/** Maps SDK errors to OpenAICallError. Only status, code, param and request ID are kept. */

interface Classification {
  readonly kind: OpenAIErrorKind;
  readonly summary: string;
  readonly outcomeUnknown: boolean;
  /** The failed call itself may have been billed (or its outcome is unknown). */
  readonly billedOrUnknown: boolean;
}

const STAGE_LABEL: Readonly<Record<OpenAIStage, string>> = {
  prompt: 'Prompt preparation',
  image: 'Image generation',
};

const BILLING_CODES = new Set([
  'insufficient_quota',
  'billing_hard_limit_reached',
  'billing_not_active',
]);

const SAFETY_CODES = new Set([
  'moderation_blocked',
  'content_policy_violation',
  'content_filter',
  'safety_violation',
]);

const SAFETY_TYPE_PATTERN = /moderation|safety|content_policy/i;

/** Request parameters that come from our configuration; a 400 on these is a config problem. */
const CONFIGURED_PARAMS = new Set([
  'model',
  'size',
  'quality',
  'background',
  'output_format',
  'n',
  'reasoning.effort',
  'text.format',
]);

const CONFIGURATION_STATUSES = new Set([401, 403, 404]);

function rejected(kind: OpenAIErrorKind, summary: string): Classification {
  return { kind, summary, outcomeUnknown: false, billedOrUnknown: false };
}

function unknownOutcome(
  kind: OpenAIErrorKind,
  summary: string,
): Classification {
  return { kind, summary, outcomeUnknown: true, billedOrUnknown: true };
}

/** The SDK error fields we classify on; nothing else from the upstream error is read. */
interface UpstreamErrorFields {
  readonly code: string | null | undefined;
  readonly type: string | undefined;
  readonly param: string | null | undefined;
}

function classifyHttp(
  error: UpstreamErrorFields,
  status: number,
): Classification {
  const code = error.code ?? '';
  const type = error.type ?? '';
  const http = `(HTTP ${status})`;
  if (CONFIGURATION_STATUSES.has(status)) {
    return rejected(
      'configuration',
      `OpenAI rejected the key, model or project access ${http}.`,
    );
  }
  if (BILLING_CODES.has(code) || BILLING_CODES.has(type)) {
    return rejected(
      'billing_or_quota',
      `OpenAI reports insufficient quota or a billing limit ${http}.`,
    );
  }
  if (status === 429) {
    return rejected('rate_limit', `OpenAI rate limit reached ${http}.`);
  }
  if (SAFETY_CODES.has(code) || SAFETY_TYPE_PATTERN.test(type)) {
    return rejected(
      'refused',
      `OpenAI refused the request on safety grounds ${http}.`,
    );
  }
  if (status === 400 && CONFIGURED_PARAMS.has(error.param ?? '')) {
    return rejected(
      'configuration',
      `OpenAI rejected a configured setting ${http}.`,
    );
  }
  if (status >= 500) {
    return {
      ...rejected('upstream', `OpenAI returned a server error ${http}.`),
      billedOrUnknown: true,
    };
  }
  return rejected('upstream', `OpenAI rejected the request ${http}.`);
}

function classify(error: unknown): Classification {
  if (error instanceof APIConnectionTimeoutError) {
    return unknownOutcome(
      'timeout',
      'No response before the timeout; the request may still have been processed.',
    );
  }
  if (
    error instanceof APIConnectionError ||
    error instanceof APIUserAbortError
  ) {
    return unknownOutcome(
      'network',
      'The connection to OpenAI failed; the request may have been processed.',
    );
  }
  if (error instanceof APIError && typeof error.status === 'number') {
    const { code, type, param } = error as APIError;
    return classifyHttp({ code, type, param }, error.status);
  }
  return unknownOutcome(
    'upstream',
    'Unexpected error during the call; the upstream outcome is unknown.',
  );
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function toOpenAICallError(
  error: unknown,
  stage: OpenAIStage,
): OpenAICallError {
  if (error instanceof OpenAICallError) {
    return error;
  }
  const classification = classify(error);
  const apiError = error instanceof APIError ? error : null;
  return new OpenAICallError({
    stage,
    kind: classification.kind,
    message: `${STAGE_LABEL[stage]} failed: ${classification.summary}`,
    outcomeUnknown: classification.outcomeUnknown,
    // A new generation repeats the (already billed) prompt call, so image failures always qualify.
    mayChargeAgain: stage === 'image' || classification.billedOrUnknown,
    requestId: stringOrNull(apiError?.requestID),
    httpStatus: typeof apiError?.status === 'number' ? apiError.status : null,
    upstreamCode: stringOrNull(apiError?.code),
    upstreamParam: stringOrNull(apiError?.param),
  });
}

/** Failure found in a completed (billed) response: refusal, truncation or invalid output. */
export function toOutputError(
  stage: OpenAIStage,
  kind: OpenAIErrorKind,
  reason: string,
  requestId: string | null,
): OpenAICallError {
  return new OpenAICallError({
    stage,
    kind,
    message: `${STAGE_LABEL[stage]} failed: ${reason}`,
    outcomeUnknown: false,
    mayChargeAgain: true,
    requestId,
  });
}
