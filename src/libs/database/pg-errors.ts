/**
 * Reads the Postgres error code behind a Drizzle query error (Drizzle wraps the pg error
 * in `cause`). Only the code and constraint name are read; messages may contain values.
 */

interface PgErrorFields {
  readonly code?: unknown;
  readonly constraint?: unknown;
  readonly cause?: unknown;
}

const UNIQUE_VIOLATION = '23505';

function fieldsOf(error: unknown): PgErrorFields | null {
  return typeof error === 'object' && error !== null ? error : null;
}

/** Name of the violated unique constraint, or null when it is another error. */
export function uniqueViolation(error: unknown): string | null {
  for (
    let current = fieldsOf(error), depth = 0;
    current && depth < 3;
    depth += 1
  ) {
    if (current.code === UNIQUE_VIOLATION) {
      return typeof current.constraint === 'string' ? current.constraint : '';
    }
    current = fieldsOf(current.cause);
  }
  return null;
}

/** Safe one-line description for logs: class name and SQLSTATE only. */
export function describeDbError(error: unknown): string {
  const fields = fieldsOf(error);
  const cause = fieldsOf(fields?.cause);
  const code = [fields?.code, cause?.code].find(
    (value) => typeof value === 'string',
  );
  const name = error instanceof Error ? error.name : 'Error';
  return code ? `${name} (SQLSTATE ${String(code)})` : name;
}
