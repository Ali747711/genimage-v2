import { randomUUID } from 'node:crypto';
import {
  mkdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';

import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';

import { APP_RUNTIME } from '../app.tokens';
import { STORAGE_DIRS } from '../libs/config';
import { StoragePathError } from '../libs/storage/errors/storage-path.error';
import {
  buildRelativePath,
  isInsideRoot,
  resolveInsideRoot,
} from '../libs/storage/storage-path';
import type { AppRuntime } from '../libs/types/app.types';

export type StorageFolder =
  typeof STORAGE_DIRS.INPUTS | typeof STORAGE_DIRS.OUTPUTS;

/**
 * Local disk storage under LOCAL_STORAGE_ROOT (PRD §9.1). Files are written to a temp path
 * and renamed into place, so a reader never sees a partial image. Every path is checked
 * against the root, lexically on write and by real path on read.
 */
@Injectable()
export class AssetStorageClient implements OnModuleInit {
  private readonly root: string;

  constructor(@Inject(APP_RUNTIME) runtime: AppRuntime) {
    this.root = runtime.config.storageRoot;
  }

  async onModuleInit(): Promise<void> {
    await Promise.all(
      Object.values(STORAGE_DIRS).map((folder) =>
        mkdir(join(this.root, folder), { recursive: true, mode: 0o700 }),
      ),
    );
  }

  /** Writes new bytes and returns the server-generated relative path. */
  async write(
    folder: StorageFolder,
    id: string,
    extension: string,
    bytes: Buffer,
  ): Promise<string> {
    const relativePath = buildRelativePath(folder, id, extension);
    const target = resolveInsideRoot(this.root, relativePath);
    const temp = resolveInsideRoot(
      this.root,
      buildRelativePath(STORAGE_DIRS.TEMP, `${id}-${randomUUID()}`, 'part'),
    );
    await writeFile(temp, bytes, { flag: 'wx', mode: 0o600 });
    try {
      await rename(temp, target);
    } catch (error) {
      await rm(temp, { force: true });
      throw error;
    }
    return relativePath;
  }

  async read(relativePath: string): Promise<Buffer> {
    const target = resolveInsideRoot(this.root, relativePath);
    const [realRoot, realTarget] = await Promise.all([
      realpath(this.root),
      realpath(target),
    ]);
    if (!isInsideRoot(realRoot, realTarget)) {
      throw new StoragePathError();
    }
    return readFile(realTarget);
  }
}
