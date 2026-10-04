import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { acquireRunLock, SpikeLockError } from './spike-lock';

const info = { pid: 4242, runId: '20261004T100000Z-pink', label: 'pink' };

async function tempLockPath(): Promise<string> {
  return join(await mkdtemp(join(tmpdir(), 'spike-lock-')), 'ledger.lock');
}

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  );
}

describe('acquireRunLock', () => {
  it('creates the lock with non-secret owner info only', async () => {
    const path = await tempLockPath();
    const now = new Date('2026-10-04T10:00:00.000Z');
    await acquireRunLock(path, info, now);
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({
      ...info,
      acquiredAt: '2026-10-04T10:00:00.000Z',
    });
  });

  it('refuses a second acquisition while the lock is held', async () => {
    const path = await tempLockPath();
    await acquireRunLock(path, info);
    const second = acquireRunLock(path, { ...info, pid: 9999 });
    await expect(second).rejects.toBeInstanceOf(SpikeLockError);
    await expect(second).rejects.toThrow(/another live run may be active/);
    await expect(second).rejects.toThrow(/delet/);
    const owner = JSON.parse(await readFile(path, 'utf8')) as { pid: number };
    expect(owner.pid).toBe(4242);
  });

  it('releases the lock so it can be acquired again', async () => {
    const path = await tempLockPath();
    const lock = await acquireRunLock(path, info);
    await lock.release();
    expect(await exists(path)).toBe(false);
    await expect(acquireRunLock(path, info)).resolves.toBeDefined();
  });
});
