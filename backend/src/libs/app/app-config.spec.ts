import { resolve } from 'node:path';

import { BACKEND_PATHS } from '../config';
import {
  databaseNameOf,
  isLoopbackHost,
  parseAppConfig,
  parseOrigin,
  withDatabaseName,
} from './app-config';
import { AppConfigError } from './errors/app-config.error';

const BASE = { DATABASE_URL: 'postgres://mac@127.0.0.1:5432/genimage_v2' };

describe('parseAppConfig', () => {
  it('applies loopback defaults and resolves storage under the backend', () => {
    expect(parseAppConfig(BASE)).toEqual({
      databaseUrl: BASE.DATABASE_URL,
      databaseName: 'genimage_v2',
      host: '127.0.0.1',
      port: 3001,
      storageRoot: resolve(BACKEND_PATHS.ROOT, '.data'),
      allowedOrigins: ['http://127.0.0.1:5173', 'http://localhost:5173'],
    });
  });

  it('reads explicit values', () => {
    const config = parseAppConfig({
      ...BASE,
      API_HOST: '::1',
      API_PORT: '4010',
      LOCAL_STORAGE_ROOT: '/tmp/genimage-store',
      ALLOWED_ORIGINS: 'http://[::1]:5173',
    });
    expect(config).toMatchObject({
      host: '::1',
      port: 4010,
      storageRoot: '/tmp/genimage-store',
      allowedOrigins: ['http://[::1]:5173'],
    });
  });

  it.each([
    [{ API_HOST: '0.0.0.0' }, 'API_HOST'],
    [{ API_HOST: '192.168.1.10' }, 'API_HOST'],
    [{ API_PORT: 'abc' }, 'API_PORT'],
    [{ API_PORT: '70000' }, 'API_PORT'],
    [{ ALLOWED_ORIGINS: 'https://example.com' }, 'ALLOWED_ORIGINS'],
    [{ ALLOWED_ORIGINS: 'http://127.0.0.1:5173/' }, 'ALLOWED_ORIGINS'],
    [{ ALLOWED_ORIGINS: ' , ' }, 'ALLOWED_ORIGINS'],
    [{ LOCAL_STORAGE_ROOT: '/' }, 'LOCAL_STORAGE_ROOT'],
    [{ LOCAL_STORAGE_ROOT: '.' }, 'LOCAL_STORAGE_ROOT'],
    [{ DATABASE_URL: 'mysql://x/y' }, 'DATABASE_URL'],
    [{ DATABASE_URL: 'postgres://127.0.0.1:5432/' }, 'DATABASE_URL'],
    [{ DATABASE_URL: '' }, 'DATABASE_URL'],
  ])('refuses %p', (override, name) => {
    expect(() => parseAppConfig({ ...BASE, ...override })).toThrow(
      AppConfigError,
    );
    expect(() => parseAppConfig({ ...BASE, ...override })).toThrow(name);
  });

  it('never puts the database URL (which may hold a password) in the error', () => {
    const secretUrl = 'postgres://user:hunter2@0.0.0.0/db';
    try {
      parseAppConfig({ DATABASE_URL: secretUrl, API_HOST: '0.0.0.0' });
      fail('expected an error');
    } catch (error) {
      expect(String(error)).not.toContain('hunter2');
    }
  });
});

describe('config helpers', () => {
  it.each([
    ['127.0.0.1', true],
    ['127.1.2.3', true],
    ['localhost', true],
    ['::1', true],
    ['[::1]', true],
    ['127.0.0.256', false],
    ['0.0.0.0', false],
    ['::', false],
    ['example.com', false],
  ])('isLoopbackHost(%s) → %s', (host, expected) => {
    expect(isLoopbackHost(host)).toBe(expected);
  });

  it('parses exact loopback origins only', () => {
    expect(parseOrigin('http://localhost:5173')).toBe('http://localhost:5173');
    expect(parseOrigin('ftp://localhost')).toBeNull();
    expect(parseOrigin('not a url')).toBeNull();
  });

  it('reads and swaps the database name', () => {
    const url = 'postgres://mac@127.0.0.1:5432/genimage_v2';
    expect(databaseNameOf(url)).toBe('genimage_v2');
    expect(databaseNameOf('nonsense')).toBeNull();
    const swapped = withDatabaseName(url, 'genimage_v2_test');
    expect(databaseNameOf(swapped)).toBe('genimage_v2_test');
    expect(swapped).toContain('mac@127.0.0.1:5432');
  });
});
