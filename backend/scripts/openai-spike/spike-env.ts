import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

import { selectEnvLines } from '../../src/libs/env/env-file';

export { selectEnvLines };

/**
 * Reads only the named variables from an env file (falling back to process.env).
 * Lines for other names are dropped before parsing, so a dry run never parses the key.
 */

function readFileOrEmpty(path: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

export function readEnvFile(
  path: string,
  names: readonly string[],
): Record<string, string> {
  const parsed = parseEnv(selectEnvLines(readFileOrEmpty(path), names));
  const entries = names.flatMap((name) => {
    const value = parsed[name] ?? process.env[name];
    return value === undefined ? [] : [[name, value] as const];
  });
  return Object.fromEntries(entries);
}
