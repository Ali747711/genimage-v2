import { isAbsolute, resolve } from 'node:path';

import { APP_DEFAULTS, APP_ENV, BACKEND_PATHS } from '../config';
import type { AppConfig } from '../types/app.types';
import { AppConfigError } from './errors/app-config.error';

/**
 * Parses the app's env values once at boot. The API is unauthenticated, so it may only bind
 * to loopback and only loopback web origins may send mutating requests (PRD §9.1).
 */

type EnvLike = Readonly<Record<string, string | undefined>>;

const IPV4_LOOPBACK = /^127\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isLoopbackHost(host: string): boolean {
  if (host === 'localhost' || host === '::1' || host === '[::1]') {
    return true;
  }
  const match = IPV4_LOOPBACK.exec(host);
  return (
    match !== null && match.slice(1).every((octet) => Number(octet) <= 255)
  );
}

function valueOf(env: EnvLike, name: string): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

export function databaseNameOf(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return null;
    }
    const name = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    return name.length > 0 && !name.includes('/') ? name : null;
  } catch {
    return null;
  }
}

/** Same server and credentials, another database (used for the isolated test database). */
export function withDatabaseName(url: string, name: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${encodeURIComponent(name)}`;
  return parsed.toString();
}

/** One allowed origin: exact `scheme://host[:port]` on a loopback host. */
export function parseOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    const isHttp = url.protocol === 'http:' || url.protocol === 'https:';
    if (!isHttp || url.origin !== value || !isLoopbackHost(url.hostname)) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

interface Parsed<T> {
  readonly value: T | null;
  readonly problem: string | null;
}

function ok<T>(value: T): Parsed<T> {
  return { value, problem: null };
}

function bad<T>(problem: string): Parsed<T> {
  return { value: null, problem };
}

function parseDatabase(env: EnvLike): Parsed<{ url: string; name: string }> {
  const url = valueOf(env, APP_ENV.DATABASE_URL);
  if (!url) {
    return bad(`${APP_ENV.DATABASE_URL} is required`);
  }
  const name = databaseNameOf(url);
  return name
    ? ok({ url, name })
    : bad(
        `${APP_ENV.DATABASE_URL} must be a postgres:// URL with a database name`,
      );
}

function parseHost(env: EnvLike): Parsed<string> {
  const host = valueOf(env, APP_ENV.API_HOST) ?? APP_DEFAULTS.API_HOST;
  return isLoopbackHost(host)
    ? ok(host)
    : bad(`${APP_ENV.API_HOST} must be a loopback address (no public binding)`);
}

function parsePort(env: EnvLike): Parsed<number> {
  const raw = valueOf(env, APP_ENV.API_PORT);
  const port = raw === undefined ? APP_DEFAULTS.API_PORT : Number(raw);
  return Number.isInteger(port) && port >= 1 && port <= 65_535
    ? ok(port)
    : bad(`${APP_ENV.API_PORT} must be an integer port`);
}

function parseStorageRoot(env: EnvLike): Parsed<string> {
  const raw =
    valueOf(env, APP_ENV.LOCAL_STORAGE_ROOT) ?? APP_DEFAULTS.LOCAL_STORAGE_ROOT;
  const root = isAbsolute(raw)
    ? resolve(raw)
    : resolve(BACKEND_PATHS.ROOT, raw);
  return root === BACKEND_PATHS.ROOT || root === resolve('/')
    ? bad(`${APP_ENV.LOCAL_STORAGE_ROOT} must be a dedicated folder`)
    : ok(root);
}

function parseOrigins(env: EnvLike): Parsed<readonly string[]> {
  const raw =
    valueOf(env, APP_ENV.ALLOWED_ORIGINS) ?? APP_DEFAULTS.ALLOWED_ORIGINS;
  const values = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const origins = values.map(parseOrigin);
  if (values.length === 0 || origins.some((origin) => origin === null)) {
    return bad(
      `${APP_ENV.ALLOWED_ORIGINS} must list exact loopback origins such as http://127.0.0.1:5173`,
    );
  }
  return ok(origins.filter((origin): origin is string => origin !== null));
}

/** Throws AppConfigError listing every problem; the process must not start. */
export function parseAppConfig(env: EnvLike): AppConfig {
  const database = parseDatabase(env);
  const host = parseHost(env);
  const port = parsePort(env);
  const storageRoot = parseStorageRoot(env);
  const origins = parseOrigins(env);
  const problems = [database, host, port, storageRoot, origins].flatMap(
    (item) => (item.problem ? [item.problem] : []),
  );
  if (
    problems.length > 0 ||
    !database.value ||
    !host.value ||
    !port.value ||
    !storageRoot.value ||
    !origins.value
  ) {
    throw new AppConfigError(problems);
  }
  return {
    databaseUrl: database.value.url,
    databaseName: database.value.name,
    host: host.value,
    port: port.value,
    storageRoot: storageRoot.value,
    allowedOrigins: origins.value,
  };
}
