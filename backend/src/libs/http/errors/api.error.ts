import type {
  ApiErrorBody,
  ApiErrorCode,
  ApiFieldIssue,
} from '../../types/api.types';

/**
 * A request failure with a stable code and a safe message. Services throw it; the global
 * filter turns it into `{ error: { code, message, fields? } }` with the given status.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fields: readonly ApiFieldIssue[] | undefined;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    fields?: readonly ApiFieldIssue[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  toBody(): ApiErrorBody {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.fields && this.fields.length > 0
          ? { fields: this.fields }
          : {}),
      },
    };
  }
}
