import { z } from 'zod';

import { ApiError } from './errors/api.error';
import {
  assertJsonContentType,
  invalidRequest,
  isJsonContentType,
  parseIdempotencyKey,
} from './request-checks';

describe('request-checks', () => {
  it.each([
    ['application/json', true],
    ['application/json; charset=utf-8', true],
    ['Application/JSON', true],
    ['text/plain', false],
    ['application/jsonx', false],
    [undefined, false],
  ])('isJsonContentType(%p) → %s', (value, expected) => {
    expect(isJsonContentType(value)).toBe(expected);
  });

  it('throws 415 for non-JSON bodies', () => {
    expect(() => assertJsonContentType('multipart/form-data')).toThrow(
      expect.objectContaining({
        status: 415,
        code: 'unsupported_media_type',
      }) as Error,
    );
  });

  it('accepts UUID-like keys and rejects others', () => {
    const key = crypto.randomUUID();
    expect(parseIdempotencyKey(key)).toBe(key);
    for (const bad of [
      undefined,
      '',
      'short',
      'with space 1234567890',
      'x'.repeat(129),
      'ключ-ключ-ключ-ключ',
    ]) {
      expect(() => parseIdempotencyKey(bad)).toThrow(ApiError);
    }
  });

  it('lists field paths and schema messages without input values', () => {
    const result = z
      .strictObject({ name: z.string().max(2, 'Too long') })
      .safeParse({ name: 'secret-value' });
    if (result.success) {
      throw new Error('expected failure');
    }
    const error = invalidRequest(result.error, 'Check inputs.');
    expect(error.toBody()).toEqual({
      error: {
        code: 'invalid_request',
        message: 'Check inputs.',
        fields: [{ field: 'name', message: 'Too long' }],
      },
    });
    expect(JSON.stringify(error.toBody())).not.toContain('secret-value');
  });

  it('omits an empty field list', () => {
    expect(new ApiError(404, 'not_found', 'Not found.', []).toBody()).toEqual({
      error: { code: 'not_found', message: 'Not found.' },
    });
  });
});
