import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  loadAllowlistedEnv,
  readEnvFileContent,
  resolveAllowlistedEnv,
  selectEnvLines,
} from './env-file';

const FILE = [
  'DATABASE_URL=postgres://file/db',
  'OPENAI_API_KEY=sk-from-file',
  'export API_PORT=4000',
  'API_HOST="127.0.0.1"',
].join('\n');

describe('env-file', () => {
  it('keeps only allowlisted lines', () => {
    expect(selectEnvLines(FILE, ['DATABASE_URL', 'API_PORT'])).toBe(
      'DATABASE_URL=postgres://file/db\nexport API_PORT=4000',
    );
  });

  it('never parses names outside the allowlist', () => {
    const env = resolveAllowlistedEnv(FILE, ['DATABASE_URL'], {});
    expect(env).toEqual({ DATABASE_URL: 'postgres://file/db' });
    expect(JSON.stringify(env)).not.toContain('sk-from-file');
  });

  it('lets the process environment win, even with an empty value', () => {
    const env = resolveAllowlistedEnv(FILE, ['OPENAI_API_KEY', 'API_HOST'], {
      OPENAI_API_KEY: '',
    });
    expect(env).toEqual({ OPENAI_API_KEY: '', API_HOST: '127.0.0.1' });
  });

  it('treats a missing file as empty and fails loudly on other read errors', () => {
    const dir = mkdtempSync(join(tmpdir(), 'env-file-'));
    try {
      expect(readEnvFileContent(join(dir, 'missing.env'))).toBe('');
      mkdirSync(join(dir, 'folder.env'));
      expect(() => readEnvFileContent(join(dir, 'folder.env'))).toThrow(
        'Cannot read env file',
      );
      writeFileSync(join(dir, '.env'), FILE);
      expect(loadAllowlistedEnv(join(dir, '.env'), ['API_PORT'], {})).toEqual({
        API_PORT: '4000',
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
