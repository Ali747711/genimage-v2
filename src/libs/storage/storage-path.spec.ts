import {
  buildRelativePath,
  isInsideRoot,
  resolveInsideRoot,
} from './storage-path';
import { StoragePathError } from './errors/storage-path.error';

const ROOT = '/srv/genimage/.data';

describe('storage-path', () => {
  it('resolves server-generated paths inside the root', () => {
    const path = buildRelativePath(
      'inputs',
      '1a2b3c4d-0000-4000-8000-000000000000',
      'png',
    );
    expect(path).toBe('inputs/1a2b3c4d-0000-4000-8000-000000000000.png');
    expect(resolveInsideRoot(ROOT, path)).toBe(`${ROOT}/${path}`);
  });

  it.each([
    '',
    '../secret',
    'inputs/../../secret',
    '/etc/passwd',
    'inputs\\..\\secret',
    'inputs//x.png',
    '.hidden',
    'inputs/.',
    'inputs/x\0.png',
  ])('rejects %p', (path) => {
    expect(() => resolveInsideRoot(ROOT, path)).toThrow(StoragePathError);
  });

  it('checks containment strictly', () => {
    expect(isInsideRoot(ROOT, `${ROOT}/a`)).toBe(true);
    expect(isInsideRoot(ROOT, ROOT)).toBe(false);
    expect(isInsideRoot(ROOT, `${ROOT}-other/a`)).toBe(false);
    expect(isInsideRoot(ROOT, '/srv/genimage')).toBe(false);
  });
});
