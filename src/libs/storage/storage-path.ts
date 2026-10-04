import { isAbsolute, relative, resolve } from 'node:path';

import { StoragePathError } from './errors/storage-path.error';

/**
 * Storage-root containment (PRD §9.1). Relative paths are always server-generated, but
 * every resolve is still checked so a bad database value can never escape the root.
 */

const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** True when `target` is strictly inside `root` (both absolute). */
export function isInsideRoot(root: string, target: string): boolean {
  const fromRoot = relative(root, target);
  return (
    fromRoot.length > 0 && !fromRoot.startsWith('..') && !isAbsolute(fromRoot)
  );
}

export function resolveInsideRoot(root: string, relativePath: string): string {
  const segments = relativePath.split('/');
  const safe =
    relativePath.length > 0 &&
    !isAbsolute(relativePath) &&
    !relativePath.includes('\\') &&
    segments.every((segment) => SAFE_SEGMENT.test(segment) && segment !== '..');
  const target = resolve(root, ...segments);
  if (!safe || !isInsideRoot(root, target)) {
    throw new StoragePathError();
  }
  return target;
}

/** `inputs/<uuid>.png` style path; folder and extension come from server constants. */
export function buildRelativePath(
  folder: string,
  id: string,
  extension: string,
): string {
  return [folder, `${id}.${extension}`].join('/');
}
