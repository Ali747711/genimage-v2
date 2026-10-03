import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runCappedLive } from './spike-capped-run';

async function tempOutDir(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'spike-capped-'));
}

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  );
}

const params = (outDir: string, maxRuns = 2) => ({
  outDir,
  maxRuns,
  runId: '20261004T100000Z-pink',
  label: 'pink',
  pid: 4242,
});

const priorRunLine = (runId: string): string =>
  `${JSON.stringify({ event: 'attempt', ts: '2026-10-04T09:00:00.000Z', runId, call: 'prompt', model: 'm' })}\n`;

describe('runCappedLive', () => {
  it('runs once under the lock and releases it after success', async () => {
    const outDir = await tempOutDir();
    const start = jest.fn((ledgerPath: string) => {
      expect(ledgerPath).toBe(join(outDir, 'ledger.jsonl'));
      return exists(join(outDir, 'ledger.lock'));
    });
    const outcome = await runCappedLive(params(outDir), start);
    expect(outcome).toMatchObject({ status: 'ran', value: true });
    expect(start).toHaveBeenCalledTimes(1);
    expect(await exists(join(outDir, 'ledger.lock'))).toBe(false);
  });

  it('releases the lock after a thrown error', async () => {
    const outDir = await tempOutDir();
    const failing = runCappedLive(params(outDir), () =>
      Promise.reject(new Error('boom')),
    );
    await expect(failing).rejects.toThrow('boom');
    expect(await exists(join(outDir, 'ledger.lock'))).toBe(false);
  });

  it('refuses without a call or ledger write when the lock exists, and keeps the lock', async () => {
    const outDir = await tempOutDir();
    const lockPath = join(outDir, 'ledger.lock');
    await writeFile(lockPath, '{"pid":1}');
    const start = jest.fn(() => Promise.resolve('ran'));
    const outcome = await runCappedLive(params(outDir), start);
    expect(outcome.status).toBe('refused');
    expect(outcome.message).toMatch(/another live run may be active/);
    expect(start).not.toHaveBeenCalled();
    expect(await exists(join(outDir, 'ledger.jsonl'))).toBe(false);
    expect(await readFile(lockPath, 'utf8')).toBe('{"pid":1}');
  });

  it('lets only one of two concurrent runs through', async () => {
    const outDir = await tempOutDir();
    let finishFirst: () => void = () => undefined;
    const firstHolds = new Promise<void>((resolve) => {
      finishFirst = resolve;
    });
    const first = runCappedLive(params(outDir, 5), () =>
      firstHolds.then(() => 'first'),
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    const secondStart = jest.fn(() => Promise.resolve('second'));
    const second = await runCappedLive(params(outDir, 5), secondStart);
    finishFirst();
    expect(second.status).toBe('refused');
    expect(secondStart).not.toHaveBeenCalled();
    expect(await first).toMatchObject({ status: 'ran', value: 'first' });
  });

  it('keeps the cap: refuses at the limit and releases the lock', async () => {
    const outDir = await tempOutDir();
    await writeFile(
      join(outDir, 'ledger.jsonl'),
      priorRunLine('r1') + priorRunLine('r2'),
    );
    const start = jest.fn(() => Promise.resolve('ran'));
    const outcome = await runCappedLive(params(outDir, 2), start);
    expect(outcome).toMatchObject({ status: 'refused' });
    expect(outcome.message).toMatch(/Run cap reached: 2 prior/);
    expect(start).not.toHaveBeenCalled();
    expect(await exists(join(outDir, 'ledger.lock'))).toBe(false);
  });

  it('runs below the cap', async () => {
    const outDir = await tempOutDir();
    await writeFile(join(outDir, 'ledger.jsonl'), priorRunLine('r1'));
    const outcome = await runCappedLive(params(outDir, 2), () =>
      Promise.resolve('ran'),
    );
    expect(outcome).toMatchObject({ status: 'ran', value: 'ran' });
  });

  it('releases the lock when the ledger is unreadable', async () => {
    const outDir = await tempOutDir();
    await writeFile(join(outDir, 'ledger.jsonl'), 'garbage\n');
    const start = jest.fn(() => Promise.resolve('ran'));
    await expect(runCappedLive(params(outDir), start)).rejects.toThrow(
      /line 1/,
    );
    expect(start).not.toHaveBeenCalled();
    expect(await exists(join(outDir, 'ledger.lock'))).toBe(false);
  });
});
