import { open, unlink } from 'node:fs/promises';

/**
 * Exclusive lock beside the ledger so two live runs cannot both pass the run cap.
 * Created with `wx` (fails if present). Stale locks are never removed automatically.
 */

export class SpikeLockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpikeLockError';
  }
}

/** Non-secret owner details written into the lock file. */
export interface RunLockOwner {
  readonly pid: number;
  readonly runId: string;
  readonly label: string;
}

export interface RunLock {
  readonly path: string;
  release(): Promise<void>;
}

function errorCode(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String(error.code)
    : undefined;
}

function lockedMessage(path: string): string {
  return [
    `Lock file ${path} already exists: another live run may be active, or a previous run crashed.`,
    'Check the ledger next to it (an "attempt" line without an "outcome" means a call may have been billed)',
    'before deleting the lock manually. Refusing to start; no provider call was made.',
  ].join(' ');
}

async function release(path: string): Promise<void> {
  try {
    await unlink(path);
  } catch (error) {
    if (errorCode(error) !== 'ENOENT') {
      throw error;
    }
  }
}

export async function acquireRunLock(
  path: string,
  owner: RunLockOwner,
  now: Date = new Date(),
): Promise<RunLock> {
  const handle = await open(path, 'wx').catch((error: unknown) => {
    throw errorCode(error) === 'EEXIST'
      ? new SpikeLockError(lockedMessage(path))
      : error;
  });
  try {
    await handle.writeFile(
      `${JSON.stringify({ ...owner, acquiredAt: now.toISOString() })}\n`,
    );
  } catch (error) {
    await handle.close();
    await release(path);
    throw error;
  }
  await handle.close();
  return { path, release: () => release(path) };
}
