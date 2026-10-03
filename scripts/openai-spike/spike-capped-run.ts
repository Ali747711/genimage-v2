import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { checkRunCap, countPriorRuns, readLedger } from './spike-ledger';
import { acquireRunLock, SpikeLockError } from './spike-lock';

/**
 * Lock → read ledger → check cap → run, with the lock held until the run ends.
 * `start` (which builds the client and makes provider calls) runs only when both
 * the lock and the cap allow it.
 */

export interface CappedRunParams {
  readonly outDir: string;
  readonly maxRuns: number;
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
    const priorRuns = countPriorRuns(await readLedger(ledgerPath));
    const cap = checkRunCap(priorRuns, params.maxRuns);
    if (!cap.allowed) {
      return { status: 'refused', message: cap.message };
    }
    const value = await start(ledgerPath);
    return { status: 'ran', message: cap.message, value };
  } finally {
    await lock.release();
  }
}
