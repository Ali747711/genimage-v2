import type { Response } from 'openai/resources/responses/responses';

import { fakeResponseBody } from '../../../test/helpers/fake-openai';
import { readPreparedPrompt } from './prompt-response';

const validOutput = {
  generationPrompt: 'Create a complete 4:5 Instagram advertisement for ...',
  conceptSummary: 'Perfume reflected in an oval mirror.',
  warnings: [],
};

function response(
  outputText: string,
  options: Parameters<typeof fakeResponseBody>[1] = {},
): Response {
  return fakeResponseBody(outputText, options) as unknown as Response;
}

describe('readPreparedPrompt', () => {
  it('returns the validated object for a completed response', () => {
    const result = readPreparedPrompt(response(JSON.stringify(validOutput)));
    expect(result).toEqual({ ok: true, prepared: validOutput });
  });

  it('fails incomplete (truncated) output as invalid_output', () => {
    const result = readPreparedPrompt(
      response('{"generationPrompt": "Create', {
        status: 'incomplete',
        incompleteReason: 'max_output_tokens',
      }),
    );
    expect(result).toEqual({
      ok: false,
      kind: 'invalid_output',
      reason: expect.stringContaining('max_output_tokens') as unknown,
    });
  });

  it('fails content-filtered incomplete output as refused', () => {
    const result = readPreparedPrompt(
      response('', {
        status: 'incomplete',
        incompleteReason: 'content_filter',
      }),
    );
    expect(result).toMatchObject({ ok: false, kind: 'refused' });
  });

  it('fails a refusal part as refused', () => {
    const result = readPreparedPrompt(
      response('', {
        content: [{ type: 'refusal', refusal: 'I cannot help with that.' }],
      }),
    );
    expect(result).toMatchObject({ ok: false, kind: 'refused' });
  });

  it.each(['failed', 'cancelled', 'in_progress', 'queued'])(
    'fails status %s',
    (status) => {
      const result = readPreparedPrompt(
        response(JSON.stringify(validOutput), { status }),
      );
      expect(result.ok).toBe(false);
    },
  );

  it.each([
    ['empty text', ''],
    ['not JSON', 'Here is your prompt: ...'],
    [
      'missing warnings',
      JSON.stringify({ ...validOutput, warnings: undefined }),
    ],
    [
      'blank prompt',
      JSON.stringify({ ...validOutput, generationPrompt: '  ' }),
    ],
    [
      'oversized prompt',
      JSON.stringify({ ...validOutput, generationPrompt: 'a'.repeat(8001) }),
    ],
    ['extra key', JSON.stringify({ ...validOutput, finalPrompt: 'x' })],
    [
      'too many warnings',
      JSON.stringify({ ...validOutput, warnings: Array(11).fill('w') }),
    ],
  ])('fails %s as invalid_output', (_label, text) => {
    expect(readPreparedPrompt(response(text))).toMatchObject({
      ok: false,
      kind: 'invalid_output',
    });
  });

  it('never echoes model output in the failure reason', () => {
    const result = readPreparedPrompt(response('SECRET-ish model text'));
    expect(result.ok ? '' : result.reason).not.toContain('SECRET-ish');
  });
});
