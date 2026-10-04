import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

import { BACKEND_PATHS } from '../libs/config';
import { WrongDatabaseError } from '../libs/database/errors/wrong-database.error';

/**
 * Applies the committed drizzle-kit SQL migrations. With `expectedDatabase`, it refuses to
 * touch any database whose actual name differs (tests and fixture mode).
 */

export interface MigrationOptions {
  readonly expectedDatabase?: string;
  readonly migrationsFolder?: string;
}

export async function currentDatabaseName(pool: Pool): Promise<string> {
  const result = await pool.query<{ name: string }>(
    'select current_database() as name',
  );
  return result.rows[0].name;
}

export async function applyMigrations(
  databaseUrl: string,
  options: MigrationOptions = {},
): Promise<{ databaseName: string }> {
  const pool = new Pool({ connectionString: databaseUrl, max: 1 });
  try {
    const databaseName = await currentDatabaseName(pool);
    if (options.expectedDatabase && databaseName !== options.expectedDatabase) {
      throw new WrongDatabaseError(databaseName, options.expectedDatabase);
    }
    await migrate(drizzle({ client: pool }), {
      migrationsFolder:
        options.migrationsFolder ?? BACKEND_PATHS.MIGRATIONS_DIR,
    });
    return { databaseName };
  } finally {
    await pool.end();
  }
}
