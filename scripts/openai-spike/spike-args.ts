import { parseArgs } from 'node:util';

import type { SpikeArgs } from './spike.types';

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
  '       [--live --max-runs <N>] [--env-file <path>]',
  'Default is a dry run: no network, no OpenAI client, OPENAI_API_KEY not read.',
].join('\n');

const LABEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
const MAX_RUNS_LIMIT = 50;

function parseMaxRuns(value: string | undefined, live: boolean): number | null {
  if (value === undefined) {
    if (live) {
      throw new SpikeUsageError('--live requires --max-runs <N>.');
    }
    return null;
  }
  if (!live) {
    throw new SpikeUsageError('--max-runs only applies together with --live.');
  }
  const maxRuns = Number(value);
  if (!Number.isInteger(maxRuns) || maxRuns < 1 || maxRuns > MAX_RUNS_LIMIT) {
    throw new SpikeUsageError(
      `--max-runs must be an integer from 1 to ${MAX_RUNS_LIMIT}.`,
    );
  }
  return maxRuns;
}

function readOptions(argv: readonly string[]) {
  try {
    return parseArgs({
      args: [...argv],
      strict: true,
      options: {
        sample: { type: 'string' },
        out: { type: 'string' },
        label: { type: 'string', default: 'run' },
        live: { type: 'boolean', default: false },
        'max-runs': { type: 'string' },
        'env-file': { type: 'string', default: '.env' },
      },
    }).values;
  } catch (error) {
    throw new SpikeUsageError(messageOf(error, 'Invalid arguments.'));
  }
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
  return {
    samplePath: values.sample,
    outDir: values.out,
    label: values.label,
    live: values.live,
    maxRuns: parseMaxRuns(values['max-runs'], values.live),
    envFile: values['env-file'],
  };
}
