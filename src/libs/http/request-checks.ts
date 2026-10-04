import type { ZodError } from 'zod';

import { GENERATION } from '../config';
import type { ApiFieldIssue } from '../types/api.types';
import { ApiError } from './errors/api.error';

/** Small request-level validations shared by controllers' services. */

/** True for `application/json` with optional parameters such as charset. */
export function isJsonContentType(value: string | undefined): boolean {
  if (!value) {
    return false;
  }
  const mediaType = value.split(';')[0].trim().toLowerCase();
  return mediaType === 'application/json';
}

export function assertJsonContentType(value: string | undefined): void {
  if (!isJsonContentType(value)) {
    throw new ApiError(
      415,
      'unsupported_media_type',
      'Send the request body as application/json.',
    );
  }
}

export function parseIdempotencyKey(value: string | undefined): string {
  if (!value || !GENERATION.IDEMPOTENCY_KEY_PATTERN.test(value)) {
    throw new ApiError(
      400,
      'invalid_idempotency_key',
      'An Idempotency-Key header of 16–128 letters, digits, "-" or "_" is required.',
    );
  }
  return value;
}

/** Field paths and our schema messages only; input values are never echoed. */
export function toFieldIssues(error: ZodError): ApiFieldIssue[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '(body)',
    message: issue.message,
  }));
}

export function invalidRequest(error: ZodError, message: string): ApiError {
  return new ApiError(400, 'invalid_request', message, toFieldIssues(error));
}
