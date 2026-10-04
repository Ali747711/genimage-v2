import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { RunFolderWriter } from './spike.types';

/** `20261004T101530Z-<label>`: sortable, filesystem-safe, unique per second. */
export function buildRunId(now: Date, label: string): string {
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
  return `${stamp}-${label}`;
}

/** Creates a fresh run folder; files are written with `wx` so nothing is overwritten. */
export async function createRunFolder(
  outDir: string,
  runId: string,
): Promise<RunFolderWriter> {
  const dir = join(outDir, runId);
  await mkdir(outDir, { recursive: true });
  await mkdir(dir);
  const write = (name: string, data: string | Buffer) =>
    writeFile(join(dir, name), data, { flag: 'wx' });
  return {
    dir,
    writeJson: (name, value) =>
      write(name, `${JSON.stringify(value, null, 2)}\n`),
    writeText: (name, text) => write(name, text),
    writeBytes: (name, bytes) => write(name, bytes),
  };
}
