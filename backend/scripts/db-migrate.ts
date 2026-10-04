/**
 * Applies the committed Drizzle migrations to DATABASE_URL (the only env name read; the
 * process environment wins over .env). Logs the target database name before migrating.
 * Usage: npm run db:migrate   or   DATABASE_URL=postgres://…/genimage_v2_test npm run db:migrate
 */
import { applyMigrations } from '../src/database/database-migrations';
import { databaseNameOf } from '../src/libs/app/app-config';
import { APP_ENV, BACKEND_PATHS } from '../src/libs/config';
import { loadAllowlistedEnv } from '../src/libs/env/env-file';

function print(line: string): void {
  process.stdout.write(`${line}\n`);
}

async function main(): Promise<number> {
  const env = loadAllowlistedEnv(
    BACKEND_PATHS.ENV_FILE,
    [APP_ENV.DATABASE_URL],
    process.env,
  );
  const url = env[APP_ENV.DATABASE_URL];
  const target = url ? databaseNameOf(url) : null;
  if (!url || !target) {
    print(
      `${APP_ENV.DATABASE_URL} is missing or is not a postgres:// URL with a database name.`,
    );
    return 1;
  }
  print(
    `Applying migrations from ${BACKEND_PATHS.MIGRATIONS_DIR} to database "${target}"…`,
  );
  const { databaseName } = await applyMigrations(url, {
    expectedDatabase: target,
  });
  print(`Migrations applied to "${databaseName}".`);
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    const name = error instanceof Error ? error.name : 'Error';
    const code = (error as { code?: unknown } | null)?.code;
    print(
      `Migration failed: ${name}${typeof code === 'string' ? ` (${code})` : ''}`,
    );
    process.exitCode = 1;
  });
