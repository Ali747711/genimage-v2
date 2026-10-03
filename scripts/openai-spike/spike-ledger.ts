import { appendFile, readFile } from 'node:fs/promises';

import { z } from 'zod';

/**
 * Append-only JSONL spend ledger. An attempt line is written before each provider call
 * and an outcome line after it, so a crash between them still shows a possibly billed call.
 */

const CallSchema = z.enum(['prompt', 'image']);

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

/** One run = one dispatched prompt call; runs that never reached the provider do not count. */
export function countPriorRuns(entries: readonly LedgerEntry[]): number {
  const runIds = entries
    .filter((entry) => entry.event === 'attempt' && entry.call === 'prompt')
    .map((entry) => entry.runId);
  return new Set(runIds).size;
}

export function checkRunCap(
  priorRuns: number,
  maxRuns: number,
): { allowed: boolean; message: string } {
  const allowed = priorRuns < maxRuns;
  const message = allowed
    ? `Run cap: ${priorRuns} prior run(s) in the ledger, cap ${maxRuns}; starting run ${priorRuns + 1}.`
    : `Run cap reached: ${priorRuns} prior run(s) in the ledger, cap ${maxRuns}. Refusing to start.`;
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
