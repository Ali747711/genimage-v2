import type { Response } from 'openai/resources/responses/responses';

import {
  type PreparedPrompt,
  PreparedPromptSchema,
} from '../dto/openai/prepared-prompt.dto';

/**
 * Checks a Responses API result before any image call may use it (PRD §6: invalid or
 * truncated output fails the request). Reasons name the problem, never the model text.
 */

export type PreparedPromptCheck =
  | { readonly ok: true; readonly prepared: PreparedPrompt }
  | {
      readonly ok: false;
      readonly kind: 'refused' | 'invalid_output' | 'upstream';
      readonly reason: string;
    };

interface OutputParts {
  readonly texts: readonly string[];
  readonly refused: boolean;
}

function collectOutput(response: Response): OutputParts {
  const parts = response.output.flatMap((item) =>
    item.type === 'message' ? item.content : [],
  );
  return {
    texts: parts.flatMap((part) =>
      part.type === 'output_text' ? [part.text] : [],
    ),
    refused: parts.some((part) => part.type === 'refusal'),
  };
}

function checkStatus(response: Response): PreparedPromptCheck | null {
  const status = response.status ?? 'completed';
  if (status === 'completed') {
    return null;
  }
  if (status === 'incomplete') {
    const reason = response.incomplete_details?.reason ?? 'unknown';
    return reason === 'content_filter'
      ? {
          ok: false,
          kind: 'refused',
          reason: 'the prompt model stopped on a content filter.',
        }
      : {
          ok: false,
          kind: 'invalid_output',
          reason: `the prompt output was incomplete (${reason}).`,
        };
  }
  if (status === 'failed') {
    const code = response.error?.code ?? 'unknown';
    return {
      ok: false,
      kind: 'upstream',
      reason: `the prompt model reported a failure (${code}).`,
    };
  }
  return {
    ok: false,
    kind: 'invalid_output',
    reason: `the prompt response was not completed (${status}).`,
  };
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

export function readPreparedPrompt(response: Response): PreparedPromptCheck {
  const statusFailure = checkStatus(response);
  if (statusFailure) {
    return statusFailure;
  }
  const output = collectOutput(response);
  if (output.refused) {
    return {
      ok: false,
      kind: 'refused',
      reason: 'the prompt model refused the request.',
    };
  }
  const text = output.texts.join('');
  if (text.trim().length === 0) {
    return {
      ok: false,
      kind: 'invalid_output',
      reason: 'the prompt model returned no text.',
    };
  }
  const json = parseJson(text);
  if (!json.ok) {
    return {
      ok: false,
      kind: 'invalid_output',
      reason: 'the prompt output was not valid JSON.',
    };
  }
  const parsed = PreparedPromptSchema.safeParse(json.value);
  if (!parsed.success) {
    const fields = [
      ...new Set(
        parsed.error.issues.map((issue) => issue.path.join('.') || '(root)'),
      ),
    ];
    return {
      ok: false,
      kind: 'invalid_output',
      reason: `the prompt output failed validation (${fields.join(', ')}).`,
    };
  }
  return { ok: true, prepared: parsed.data };
}
