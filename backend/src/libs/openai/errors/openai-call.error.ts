import type {
  OpenAIErrorKind,
  OpenAIStage,
  SafeOpenAIError,
} from '../../types/openai.types';

export interface OpenAICallErrorInit {
  readonly stage: OpenAIStage;
  readonly kind: OpenAIErrorKind;
  readonly message: string;
  readonly outcomeUnknown: boolean;
  readonly mayChargeAgain: boolean;
  readonly requestId?: string | null;
  readonly httpStatus?: number | null;
  readonly upstreamCode?: string | null;
  readonly upstreamParam?: string | null;
}

/**
 * Secret-safe failure of one OpenAI call. The message is ours, never the upstream text
 * (which can echo masked key fragments), and no SDK error, headers or body are attached.
 *
 * - outcomeUnknown: the request may have been processed upstream (timeouts, connection loss).
 * - mayChargeAgain: this attempt may already have been billed, so a new generation could pay again.
 */
export class OpenAICallError extends Error {
  readonly stage: OpenAIStage;
  readonly kind: OpenAIErrorKind;
  readonly outcomeUnknown: boolean;
  readonly mayChargeAgain: boolean;
  readonly requestId: string | null;
  readonly httpStatus: number | null;
  readonly upstreamCode: string | null;
  readonly upstreamParam: string | null;

  constructor(init: OpenAICallErrorInit) {
    super(init.message);
    this.name = 'OpenAICallError';
    this.stage = init.stage;
    this.kind = init.kind;
    this.outcomeUnknown = init.outcomeUnknown;
    this.mayChargeAgain = init.mayChargeAgain;
    this.requestId = init.requestId ?? null;
    this.httpStatus = init.httpStatus ?? null;
    this.upstreamCode = init.upstreamCode ?? null;
    this.upstreamParam = init.upstreamParam ?? null;
  }

  toSafeJSON(): SafeOpenAIError {
    return {
      stage: this.stage,
      kind: this.kind,
      message: this.message,
      outcomeUnknown: this.outcomeUnknown,
      mayChargeAgain: this.mayChargeAgain,
      requestId: this.requestId,
      httpStatus: this.httpStatus,
      upstreamCode: this.upstreamCode,
      upstreamParam: this.upstreamParam,
    };
  }
}
