import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { describeDbError } from '../libs/database/pg-errors';
import { ApiError } from '../libs/http/errors/api.error';
import type { ApiErrorCode } from '../libs/types/api.types';

/**
 * One error envelope for every 4xx/5xx: `{ error: { code, message, fields? } }`.
 * Framework and library messages are replaced by ours; nothing upstream is echoed.
 * Logs carry the error class and SQLSTATE only — never URLs, headers, bodies or keys.
 */

const GENERIC: Readonly<
  Record<number, { code: ApiErrorCode; message: string }>
> = {
  400: { code: 'invalid_request', message: 'The request is invalid.' },
  404: { code: 'not_found', message: 'Not found.' },
  413: { code: 'payload_too_large', message: 'The request body is too large.' },
  415: { code: 'unsupported_media_type', message: 'Unsupported content type.' },
};

function isMultipart(request: Request): boolean {
  return (request.headers['content-type'] ?? '')
    .toLowerCase()
    .startsWith('multipart/');
}

function isJsonSyntaxError(exception: HttpException): boolean {
  const cause = (exception as { cause?: unknown }).cause;
  return (
    cause instanceof SyntaxError ||
    exception.message.toLowerCase().includes('json')
  );
}

export function fromHttpException(
  exception: HttpException,
  request: Request,
): ApiError {
  const status = exception.getStatus();
  if (status === 413 && isMultipart(request)) {
    return new ApiError(
      413,
      'file_too_large',
      'Each image must be 10 MiB or smaller.',
    );
  }
  if (status === 400 && isMultipart(request)) {
    return new ApiError(
      400,
      'invalid_upload',
      'Send one image in the "file" field and its "role" (product or inspiration).',
    );
  }
  if (status === 400 && isJsonSyntaxError(exception)) {
    return new ApiError(
      400,
      'invalid_json',
      'The request body is not valid JSON.',
    );
  }
  const generic = GENERIC[status];
  if (generic) {
    return new ApiError(status, generic.code, generic.message);
  }
  return status >= 500
    ? new ApiError(500, 'internal_error', 'Something went wrong on the server.')
    : new ApiError(
        status,
        'invalid_request',
        'The request could not be processed.',
      );
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    const error = this.toApiError(exception, request);
    if (error.status >= 500) {
      this.logger.error(
        `Unhandled ${describeDbError(exception)} on ${request.method}`,
      );
    }
    response.status(error.status).json(error.toBody());
  }

  private toApiError(exception: unknown, request: Request): ApiError {
    if (exception instanceof ApiError) {
      return exception;
    }
    if (exception instanceof HttpException) {
      return fromHttpException(exception, request);
    }
    return new ApiError(
      500,
      'internal_error',
      'Something went wrong on the server.',
    );
  }
}
