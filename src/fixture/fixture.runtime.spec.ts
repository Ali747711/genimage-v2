import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { BACKEND_PATHS } from '../libs/config';
import { FixtureOpenAIClient } from './fixture-openai.client';
import { loadFixtureRuntime } from './fixture.runtime';

describe('loadFixtureRuntime', () => {
  let dir: string;
  let envFile: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'fixture-runtime-'));
    envFile = join(dir, '.env');
    writeFileSync(
      envFile,
      [
        'DATABASE_URL=postgres://mac@127.0.0.1:5432/genimage_v2',
        'LOCAL_STORAGE_ROOT=.data',
        'OPENAI_API_KEY=sk-file-sentinel',
      ].join('\n'),
    );
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('uses the test database, the fixture storage root and the fake client', () => {
    const runtime = loadFixtureRuntime({
      envFile,
      processEnv: { OPENAI_API_KEY: 'sk-process' },
    });
    expect(runtime.mode).toBe('fixture');
    expect(runtime.config.databaseName).toBe('genimage_v2_test');
    expect(runtime.config.storageRoot).toBe(
      resolve(BACKEND_PATHS.ROOT, '.data-fixture'),
    );
    expect(runtime.openai.client).toBeInstanceOf(FixtureOpenAIClient);
    expect(runtime.openai.config.apiKey).toBeNull();
    expect(runtime.openai.config.readiness.ready).toBe(true);
    const text = JSON.stringify(runtime);
    expect(text).not.toContain('sk-file-sentinel');
    expect(text).not.toContain('sk-process');
  });

  it('requires DATABASE_URL', () => {
    writeFileSync(envFile, 'OPENAI_API_KEY=x');
    expect(() => loadFixtureRuntime({ envFile, processEnv: {} })).toThrow(
      'DATABASE_URL',
    );
  });
});
