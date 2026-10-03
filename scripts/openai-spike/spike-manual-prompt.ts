import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { OPENAI } from '../../src/libs/config';
import { SpikeInputError } from './spike-sample';
import type { ManualPrompt } from './spike.types';

/**
 * Loads the owner's playground prompt for the image-only baseline (PRD §4.1). The text is
 * kept verbatim; only a leading UTF-8 BOM is dropped, because it is encoding, not prompt.
 * Validated here, before any lock or ledger line, so a bad file never counts as an attempt.
 */

const utf8 = new TextDecoder('utf-8', { fatal: true });

async function readBytes(path: string): Promise<Buffer> {
  try {
    return await readFile(path);
  } catch {
    throw new SpikeInputError(`Cannot read the manual prompt file at ${path}.`);
  }
}

function decode(bytes: Buffer, path: string): string {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new SpikeInputError(
      `The manual prompt at ${path} is not valid UTF-8.`,
    );
  }
}

export async function loadManualPrompt(path: string): Promise<ManualPrompt> {
  const text = decode(await readBytes(path), path);
  if (text.trim().length === 0) {
    throw new SpikeInputError(`The manual prompt at ${path} is empty.`);
  }
  // Same unit and limit as OpenAIService.assertFinalPrompt; UTF-16 length ≥ code points.
  if (text.length > OPENAI.IMAGE_PROMPT_MAX_CHARS) {
    throw new SpikeInputError(
      `The manual prompt at ${path} has ${text.length} characters; the image-edit limit is ${OPENAI.IMAGE_PROMPT_MAX_CHARS}.`,
    );
  }
  return {
    sourcePath: path,
    text,
    length: text.length,
    sha256: createHash('sha256').update(text, 'utf8').digest('hex'),
  };
}
