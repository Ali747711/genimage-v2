import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadApiRuntime } from './app.runtime';

describe('loadApiRuntime', () => {
  let dir: string;
  let envFile: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'runtime-'));
    envFile = join(dir, '.env');
    writeFileSync(
      envFile,
      [
        'DATABASE_URL=postgres://mac@127.0.0.1:5432/genimage_v2',
        'OPENAI_API_KEY=sk-file-sentinel',
        'OPENAI_PROMPT_MODEL=gpt-test-prompt',
        'OPENAI_IMAGE_MODEL=gpt-test-image',
        'UNRELATED_SECRET=nope',
      ].join('\n'),
    );
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('builds a ready api runtime with a real client from the env file', () => {
    const runtime = loadApiRuntime({ envFile, processEnv: {} });
    expect(runtime.mode).toBe('api');
    expect(runtime.openai.config.readiness.ready).toBe(true);
    expect(runtime.openai.client).not.toBeNull();
    expect(runtime.config.databaseName).toBe('genimage_v2');
  });

  it('lets an empty OPENAI_API_KEY in the process environment override .env', () => {
    const runtime = loadApiRuntime({
      envFile,
      processEnv: { OPENAI_API_KEY: '' },
    });
    expect(runtime.openai.config.apiKey).toBeNull();
    expect(runtime.openai.config.readiness).toEqual({
      ready: false,
      missing: ['OPENAI_API_KEY'],
      invalid: [],
    });
    expect(runtime.openai.client).toBeNull();
    expect(JSON.stringify(runtime)).not.toContain('sk-file-sentinel');
  });

  it('refuses to boot on a public bind address', () => {
    expect(() =>
      loadApiRuntime({ envFile, processEnv: { API_HOST: '0.0.0.0' } }),
    ).toThrow('API_HOST');
  });
});
