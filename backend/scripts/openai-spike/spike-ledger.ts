import { appendFile, readFile } from 'node:fs/promises';

import { z } from 'zod';

import type { CallCounts, SpikeMode } from './spike.types';

/**
 * Append-only JSONL spend ledger. An attempt line is written before each provider call
 * and an outcome line after it, so a crash between them still shows a possibly billed call.
 * The caps count attempt lines, so every dispatched call counts in every mode.
 */

const CallSchema = z.enum(['prompt', 'image']);
const ModeSchema = z.enum(['auto', 'manual']);

const SafeErrorSchema = z.object({
  stage: CallSchema,
  kind: z.enum([
    'configuration',
    'billing_or_quota',
    'rate_limit',
    'refused',
    'invalid_output',
    'timeout',
    'network',
    'upstream',
  ]),
  message: z.string(),
  outcomeUnknown: z.boolean(),
  mayChargeAgain: z.boolean(),
  requestId: z.string().nullable(),
  httpStatus: z.number().nullable(),
  upstreamCode: z.string().nullable(),
  upstreamParam: z.string().nullable(),
});

const LedgerEntrySchema = z.discriminatedUnion('event', [
  z.object({
    event: z.literal('attempt'),
    ts: z.string(),
    runId: z.string().min(1),
    mode: ModeSchema,
    call: CallSchema,
    model: z.string(),
  }),
  z.object({
    event: z.literal('outcome'),
    ts: z.string(),
    runId: z.string().min(1),
    call: CallSchema,
    status: z.enum(['success', 'failure']),
    requestId: z.string().nullable(),
    durationMs: z.number().nullable(),
    usage: z.unknown(),
    error: SafeErrorSchema.nullable(),
  }),
]);

export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;

function parseLine(line: string, lineNumber: number): LedgerEntry {
  try {
    return LedgerEntrySchema.parse(JSON.parse(line));
  } catch {
    throw new Error(
      `Ledger line ${lineNumber} is unreadable; refusing to start so the run cap cannot be bypassed.`,
    );
  }
}

/** Strict: any malformed line throws, so a damaged ledger can never undercount spend. */
export function parseLedger(text: string): LedgerEntry[] {
  return text
    .split('\n')
    .map((line, index) => ({ line: line.trim(), lineNumber: index + 1 }))
    .filter(({ line }) => line.length > 0)
    .map(({ line, lineNumber }) => parseLine(line, lineNumber));
}

/** Provider calls one run of each mode makes at most. */
export const PLANNED_CALLS: Readonly<Record<SpikeMode, CallCounts>> = {
  auto: { prompt: 1, image: 1 },
  manual: { prompt: 0, image: 1 },
};

/** Attempt lines per call, across all runs and modes; attempts without an outcome count too. */
export function countPriorCalls(entries: readonly LedgerEntry[]): CallCounts {
  const attempts = (call: 'prompt' | 'image'): number =>
    entries.filter((entry) => entry.event === 'attempt' && entry.call === call)
      .length;
  return { prompt: attempts('prompt'), image: attempts('image') };
}

/** A cap only applies to calls the mode makes: manual runs ignore the prompt cap. */
export function checkCallCaps(
  prior: CallCounts,
  caps: CallCounts,
  mode: SpikeMode,
): { allowed: boolean; message: string } {
  const planned = PLANNED_CALLS[mode];
  const fits = (call: 'prompt' | 'image'): boolean =>
    planned[call] === 0 || prior[call] + planned[call] <= caps[call];
  const allowed = fits('prompt') && fits('image');
  const counts = `ledger has prompt attempts ${prior.prompt} (cap ${caps.prompt}), image attempts ${prior.image} (cap ${caps.image})`;
  const needs = `${mode} mode makes ${planned.prompt} prompt + ${planned.image} image call(s)`;
  const message = allowed
    ? `Call caps: ${counts}; ${needs}. Starting.`
    : `Call cap reached: ${counts}; ${needs}. Refusing to start; no provider call was made.`;
  return { allowed, message };
}

export async function readLedger(path: string): Promise<LedgerEntry[]> {
  try {
    return parseLedger(await readFile(path, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

export async function appendLedgerEntry(
  path: string,
  entry: LedgerEntry,
): Promise<void> {
  await appendFile(path, `${JSON.stringify(entry)}\n`, 'utf8');
}
