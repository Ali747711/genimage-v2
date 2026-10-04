import {
  type ArgumentsHost,
  BadRequestException,
  HttpException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import type { Request } from 'express';

import { ApiError } from '../libs/http/errors/api.error';
import { ApiExceptionFilter, fromHttpException } from './api-exception.filter';

function request(contentType = 'application/json'): Request {
  return {
    method: 'POST',
    headers: { 'content-type': contentType },
  } as unknown as Request;
}

interface FakeResponse {
  status(code: number): FakeResponse;
  json(body: unknown): void;
}

function run(exception: unknown) {
  const sent: { status?: number; body?: unknown } = {};
  const response: FakeResponse = {
    status: (code) => {
      sent.status = code;
      return response;
    },
    json: (body) => {
      sent.body = body;
    },
  };
  const host = {
    switchToHttp: () => ({
      getRequest: () => request(),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
  new ApiExceptionFilter().catch(exception, host);
  return sent;
}

describe('ApiExceptionFilter', () => {
  it('maps framework exceptions to our codes and messages', () => {
    expect(
      fromHttpException(
        new PayloadTooLargeException('File too large'),
        request('multipart/form-data; boundary=x'),
      ).code,
    ).toBe('file_too_large');
    expect(
      fromHttpException(
        new BadRequestException('Unexpected field - other'),
        request('multipart/form-data'),
      ).code,
    ).toBe('invalid_upload');
    expect(
      fromHttpException(
        new BadRequestException('Unexpected token } in JSON'),
        request(),
      ).code,
    ).toBe('invalid_json');
    expect(
      fromHttpException(new PayloadTooLargeException(), request()).code,
    ).toBe('payload_too_large');
    expect(
      fromHttpException(
        new NotFoundException('Cannot GET /x'),
        request(),
      ).toBody(),
    ).toEqual({
      error: { code: 'not_found', message: 'Not found.' },
    });
    expect(
      fromHttpException(new HttpException('teapot', 418), request()).code,
    ).toBe('invalid_request');
    expect(
      fromHttpException(new HttpException('boom', 502), request()).code,
    ).toBe('internal_error');
  });

  it('passes ApiError through and hides unexpected errors', () => {
    expect(run(new ApiError(409, 'busy', 'Busy.'))).toEqual({
      status: 409,
      body: { error: { code: 'busy', message: 'Busy.' } },
    });
    const hidden = run(new Error('password=hunter2'));
    expect(hidden.status).toBe(500);
    expect(JSON.stringify(hidden.body)).not.toContain('hunter2');
  });
});
