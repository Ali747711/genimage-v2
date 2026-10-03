import { parseArgs } from 'node:util';

import type { CallCounts, SpikeArgs } from './spike.types';

/** Structural read: errors from node: modules can come from another realm (e.g. under Jest). */
export function messageOf(error: unknown, fallback: string): string {
  return typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
    ? error.message
    : fallback;
}

export class SpikeUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpikeUsageError';
  }
}

export const SPIKE_USAGE = [
  'Usage: npm run spike:openai -- --sample <file.json> --out <dir> [--label <name>]',
  '       [--manual-prompt <file.txt>] [--env-file <path>]',
  '       [--live --max-prompt-calls <P> --max-image-calls <I>]',
  'Default is a dry run: no network, no OpenAI client, OPENAI_API_KEY not read, no files written.',
  'Auto mode: one prompt call, then one image call. --manual-prompt: one image call with the',
  "file's UTF-8 text sent verbatim (no prompt call, no copy section): the owner's baseline.",
  'Caps count ledger attempt lines in <dir> across all runs and modes: P 0-50, I 1-50.',
].join('\n');

const LABEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
const MAX_CALLS_LIMIT = 50;

interface CapOption {
  readonly name: string;
  readonly min: number;
}

const PROMPT_CAP: CapOption = { name: '--max-prompt-calls', min: 0 };
const IMAGE_CAP: CapOption = { name: '--max-image-calls', min: 1 };

function parseCap(option: CapOption, value: string | undefined): number {
  if (value === undefined) {
    throw new SpikeUsageError(
      `--live requires ${PROMPT_CAP.name} <P> and ${IMAGE_CAP.name} <I>; ${option.name} is missing.`,
    );
  }
  const cap = value.trim() === '' ? Number.NaN : Number(value);
  if (!Number.isInteger(cap) || cap < option.min || cap > MAX_CALLS_LIMIT) {
    throw new SpikeUsageError(
      `${option.name} must be an integer from ${option.min} to ${MAX_CALLS_LIMIT}.`,
    );
  }
  return cap;
}

/** Fails clearly instead of with "Unknown option" so old commands are not silently uncapped. */
function rejectRemovedOptions(argv: readonly string[]): void {
  if (
    argv.some((arg) => arg === '--max-runs' || arg.startsWith('--max-runs='))
  ) {
    throw new SpikeUsageError(
      `--max-runs was replaced by ${PROMPT_CAP.name} <P> and ${IMAGE_CAP.name} <I>.`,
    );
  }
}

function readOptions(argv: readonly string[]) {
  rejectRemovedOptions(argv);
  try {
    return parseArgs({
      args: [...argv],
      strict: true,
      options: {
        sample: { type: 'string' },
        out: { type: 'string' },
        label: { type: 'string', default: 'run' },
        live: { type: 'boolean', default: false },
        'manual-prompt': { type: 'string' },
        'max-prompt-calls': { type: 'string' },
        'max-image-calls': { type: 'string' },
        'env-file': { type: 'string', default: '.env' },
      },
    }).values;
  } catch (error) {
    throw new SpikeUsageError(messageOf(error, 'Invalid arguments.'));
  }
}

type SpikeOptions = ReturnType<typeof readOptions>;

function parseManualPromptPath(value: string | undefined): string | null {
  if (value === undefined) {
    return null;
  }
  if (value.trim() === '') {
    throw new SpikeUsageError('--manual-prompt needs a file path.');
  }
  return value;
}

function parseCaps(values: SpikeOptions): CallCounts | null {
  const prompt = values['max-prompt-calls'];
  const image = values['max-image-calls'];
  if (!values.live) {
    if (prompt !== undefined || image !== undefined) {
      throw new SpikeUsageError(
        `${PROMPT_CAP.name} and ${IMAGE_CAP.name} only apply together with --live.`,
      );
    }
    return null;
  }
  return {
    prompt: parseCap(PROMPT_CAP, prompt),
    image: parseCap(IMAGE_CAP, image),
  };
}

export function parseSpikeArgs(argv: readonly string[]): SpikeArgs {
  const values = readOptions(argv);
  if (!values.sample) {
    throw new SpikeUsageError('--sample <file.json> is required.');
  }
  if (!values.out) {
    throw new SpikeUsageError('--out <dir> is required.');
  }
  if (!LABEL_PATTERN.test(values.label)) {
    throw new SpikeUsageError(
      '--label must be 1-40 letters, digits, "-" or "_".',
    );
  }
  const common = {
    samplePath: values.sample,
    outDir: values.out,
    label: values.label,
    envFile: values['env-file'],
    manualPromptPath: parseManualPromptPath(values['manual-prompt']),
  };
  const caps = parseCaps(values);
  return caps
    ? { ...common, live: true, caps }
    : { ...common, live: false, caps: null };
}
