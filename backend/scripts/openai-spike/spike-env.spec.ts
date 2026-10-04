import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readEnvFile, selectEnvLines } from './spike-env';

const content = [
  '# comment',
  'OPENAI_API_KEY=sk-proj-secret',
  'OPENAI_PROMPT_MODEL=gpt-6-luna',
  'export OPENAI_IMAGE_SIZE="1024x1280"',
  'OPENAI_TIMEOUT_MS=',
  'DATABASE_URL=postgres://user:pass@localhost/db',
].join('\n');

describe('selectEnvLines', () => {
  it('keeps only the requested names', () => {
    const selected = selectEnvLines(content, [
      'OPENAI_PROMPT_MODEL',
      'OPENAI_IMAGE_SIZE',
      'OPENAI_TIMEOUT_MS',
    ]);
    expect(selected).not.toContain('sk-proj-secret');
    expect(selected).not.toContain('DATABASE_URL');
    expect(selected.split('\n')).toHaveLength(3);
  });

  it('does not match a name that is only a prefix', () => {
    expect(selectEnvLines('OPENAI_API_KEY_OLD=x', ['OPENAI_API_KEY'])).toBe('');
  });
});

describe('readEnvFile', () => {
  it('returns only requested names, without the key unless asked', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spike-env-'));
    const path = join(dir, '.env');
    await writeFile(path, content);
    const env = readEnvFile(path, ['OPENAI_PROMPT_MODEL', 'OPENAI_IMAGE_SIZE']);
    expect(env).toEqual({
      OPENAI_PROMPT_MODEL: 'gpt-6-luna',
      OPENAI_IMAGE_SIZE: '1024x1280',
    });
    expect(readEnvFile(path, ['OPENAI_API_KEY'])).toEqual({
      OPENAI_API_KEY: 'sk-proj-secret',
    });
  });

  it('treats a missing file as empty', () => {
    expect(readEnvFile('/nonexistent/.env', ['OPENAI_PROMPT_MODEL'])).toEqual(
      {},
    );
  });
});
