import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { checkCallCaps, countPriorCalls, readLedger } from './spike-ledger';
import { acquireRunLock, SpikeLockError } from './spike-lock';
import type { CallCounts, SpikeMode } from './spike.types';

/**
 * Lock → read ledger → check both call caps → run, with the lock held until the run ends.
 * `start` (which builds the client and makes provider calls) runs only when both
 * the lock and the caps allow it.
 */

export interface CappedRunParams {
  readonly outDir: string;
  readonly caps: CallCounts;
  readonly mode: SpikeMode;
  readonly runId: string;
  readonly label: string;
  readonly pid: number;
}

export type CappedRunOutcome<T> =
  | { readonly status: 'refused'; readonly message: string }
  | { readonly status: 'ran'; readonly message: string; readonly value: T };

export const LEDGER_FILE = 'ledger.jsonl';
export const LOCK_FILE = 'ledger.lock';

export async function runCappedLive<T>(
  params: CappedRunParams,
  start: (ledgerPath: string) => Promise<T>,
): Promise<CappedRunOutcome<T>> {
  await mkdir(params.outDir, { recursive: true });
  const ledgerPath = join(params.outDir, LEDGER_FILE);
  const lock = await acquireRunLock(join(params.outDir, LOCK_FILE), {
    pid: params.pid,
    runId: params.runId,
    label: params.label,
  }).catch((error: unknown) => {
    if (error instanceof SpikeLockError) {
      return error;
    }
    throw error;
  });
  if (lock instanceof SpikeLockError) {
    return { status: 'refused', message: lock.message };
  }
  try {
    const prior = countPriorCalls(await readLedger(ledgerPath));
    const cap = checkCallCaps(prior, params.caps, params.mode);
    if (!cap.allowed) {
      return { status: 'refused', message: cap.message };
    }
    const value = await start(ledgerPath);
    return { status: 'ran', message: cap.message, value };
  } finally {
    await lock.release();
  }
}
