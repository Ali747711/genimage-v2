import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from 'openai';

import { apiErrorBody } from '../../../test/helpers/fake-openai';
import type { OpenAIStage } from '../types/openai.types';
import { toOpenAICallError } from './error-mapping';
import { OpenAICallError } from './errors/openai-call.error';

function httpError(
  status: number,
  code: string | null,
  type?: string,
  param?: string | null,
): APIError {
  return APIError.generate(
    status,
    apiErrorBody(code, type, param),
    undefined,
    new Headers({ 'x-request-id': 'req_abc', authorization: 'Bearer leak' }),
  );
}

function map(error: unknown, stage: OpenAIStage = 'prompt') {
  return toOpenAICallError(error, stage);
}

describe('toOpenAICallError', () => {
  it.each([
    [401, null, 'configuration'],
    [403, 'model_not_allowed', 'configuration'],
    [404, 'model_not_found', 'configuration'],
    [429, 'insufficient_quota', 'billing_or_quota'],
    [429, 'rate_limit_exceeded', 'rate_limit'],
    [429, null, 'rate_limit'],
    [400, 'billing_hard_limit_reached', 'billing_or_quota'],
    [400, 'moderation_blocked', 'refused'],
    [400, 'content_policy_violation', 'refused'],
    [400, 'invalid_value', 'upstream'],
    [409, null, 'upstream'],
    [422, null, 'upstream'],
    [500, null, 'upstream'],
    [503, null, 'upstream'],
  ])('maps HTTP %i code=%s to %s', (status, code, kind) => {
    const mapped = map(httpError(status, code));
    expect(mapped).toBeInstanceOf(OpenAICallError);
    expect(mapped.kind).toBe(kind);
    expect(mapped.httpStatus).toBe(status);
    expect(mapped.requestId).toBe('req_abc');
    expect(mapped.outcomeUnknown).toBe(false);
  });

  it('maps safety error types to refused', () => {
    const mapped = map(
      httpError(400, null, 'image_generation_user_error_safety'),
    );
    expect(mapped.kind).toBe('refused');
  });

  it('maps a rejected configured parameter to configuration', () => {
    const mapped = map(
      httpError(400, 'invalid_value', undefined, 'size'),
      'image',
    );
    expect(mapped.kind).toBe('configuration');
    expect(mapped.upstreamParam).toBe('size');
  });

  it('maps a timeout to timeout with an unknown outcome', () => {
    const mapped = map(new APIConnectionTimeoutError());
    expect(mapped).toMatchObject({
      kind: 'timeout',
      outcomeUnknown: true,
      mayChargeAgain: true,
      httpStatus: null,
    });
  });

  it.each([
    ['connection', new APIConnectionError({ message: 'Connection error.' })],
    ['abort', new APIUserAbortError()],
  ])('maps a %s error to network with an unknown outcome', (_label, error) => {
    expect(map(error)).toMatchObject({ kind: 'network', outcomeUnknown: true });
  });

  it('maps unexpected errors conservatively', () => {
    expect(map(new TypeError('boom'))).toMatchObject({
      kind: 'upstream',
      outcomeUnknown: true,
      mayChargeAgain: true,
    });
  });

  describe('mayChargeAgain', () => {
    it('is false for rejected prompt calls that did no billable work', () => {
      expect(map(httpError(401, null)).mayChargeAgain).toBe(false);
      expect(map(httpError(429, 'insufficient_quota')).mayChargeAgain).toBe(
        false,
      );
      expect(map(httpError(429, null)).mayChargeAgain).toBe(false);
    });

    it('is true for every image-stage failure (the prompt call was already billed)', () => {
      expect(map(httpError(401, null), 'image').mayChargeAgain).toBe(true);
      expect(
        map(httpError(400, 'moderation_blocked'), 'image').mayChargeAgain,
      ).toBe(true);
    });

    it('is true for upstream 5xx', () => {
      expect(map(httpError(500, null)).mayChargeAgain).toBe(true);
    });
  });

  it('keeps stage and passes an existing OpenAICallError through', () => {
    const original = map(httpError(401, null), 'image');
    expect(original.stage).toBe('image');
    expect(map(original, 'prompt')).toBe(original);
  });

  it('never carries upstream text, key fragments or headers', () => {
    const mapped = map(httpError(401, 'invalid_api_key'));
    const serialized = JSON.stringify(mapped.toSafeJSON());
    expect(mapped.message).not.toContain('Upstream says');
    expect(serialized).not.toContain('sk-');
    expect(serialized).not.toContain('Bearer');
    expect(mapped.cause).toBeUndefined();
    expect(mapped.toSafeJSON()).toEqual({
      stage: 'prompt',
      kind: 'configuration',
      message: expect.any(String) as unknown,
      outcomeUnknown: false,
      mayChargeAgain: false,
      requestId: 'req_abc',
      httpStatus: 401,
      upstreamCode: 'invalid_api_key',
      upstreamParam: null,
    });
  });
});
