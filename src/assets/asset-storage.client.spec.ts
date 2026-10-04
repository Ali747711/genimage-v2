import { mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { AppRuntime } from '../libs/types/app.types';
import { StoragePathError } from '../libs/storage/errors/storage-path.error';
import { AssetStorageClient } from './asset-storage.client';

describe('AssetStorageClient', () => {
  let root: string;
  let outside: string;
  let storage: AssetStorageClient;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'storage-root-'));
    outside = await mkdtemp(join(tmpdir(), 'storage-outside-'));
    storage = new AssetStorageClient({
      config: { storageRoot: root },
    } as AppRuntime);
    await storage.onModuleInit();
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  });

  it('writes through a temp file and reads the same bytes back', async () => {
    const bytes = Buffer.from('image-bytes');
    const path = await storage.write('outputs', 'abc', 'png', bytes);
    expect(path).toBe('outputs/abc.png');
    expect(await storage.read(path)).toEqual(bytes);
    expect(await readdir(join(root, 'tmp'))).toEqual([]);
  });

  it('refuses traversal and symlink escapes', async () => {
    await writeFile(join(outside, 'secret.png'), 'secret');
    await symlink(outside, join(root, 'inputs', 'link'));
    await expect(storage.read('../secret.png')).rejects.toThrow(
      StoragePathError,
    );
    await expect(storage.read('inputs/link/secret.png')).rejects.toThrow(
      StoragePathError,
    );
    await expect(
      storage.write('inputs', '../escape', 'png', Buffer.from('x')),
    ).rejects.toThrow(StoragePathError);
  });

  it('cleans up the temp file when the final rename fails', async () => {
    await writeFile(join(root, 'inputs', 'taken'), 'x');
    await rm(join(root, 'inputs'), { recursive: true, force: true });
    await writeFile(join(root, 'inputs'), 'not a folder');
    await expect(
      storage.write('inputs', 'abc', 'png', Buffer.from('x')),
    ).rejects.toThrow();
    expect(await readdir(join(root, 'tmp'))).toEqual([]);
  });
});
