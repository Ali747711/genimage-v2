import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/**
 * Reads only allowlisted names from an env file. Lines for other names (such as the
 * OpenAI key in fixture mode) are dropped before parsing, so they are never read.
 * A variable present in the process environment always wins, even when empty.
 */

type EnvLike = Readonly<Record<string, string | undefined>>;

function escapeName(name: string): string {
  return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function selectEnvLines(
  content: string,
  names: readonly string[],
): string {
  const patterns = names.map(
    (name) => new RegExp(`^\\s*(?:export\\s+)?${escapeName(name)}\\s*=`),
  );
  return content
    .split(/\r?\n/)
    .filter((line) => patterns.some((pattern) => pattern.test(line)))
    .join('\n');
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'ENOENT'
  );
}

/** A missing file is an empty env; any other read error fails loudly (path only). */
export function readEnvFileContent(path: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (isMissingFile(error)) {
      return '';
    }
    throw new Error(`Cannot read env file ${path}`);
  }
}

/** Merges allowlisted file values under the process environment. */
export function resolveAllowlistedEnv(
  fileContent: string,
  names: readonly string[],
  processEnv: EnvLike,
): Record<string, string> {
  const fromFile = parseEnv(selectEnvLines(fileContent, names));
  const entries = names.flatMap((name) => {
    const value = processEnv[name] ?? fromFile[name];
    return value === undefined ? [] : [[name, value] as const];
  });
  return Object.fromEntries(entries);
}

export function loadAllowlistedEnv(
  path: string,
  names: readonly string[],
  processEnv: EnvLike,
): Record<string, string> {
  return resolveAllowlistedEnv(readEnvFileContent(path), names, processEnv);
}
