import { Pool } from 'pg';

import {
  applyMigrations,
  currentDatabaseName,
} from '../../src/database/database-migrations';
import { withDatabaseName } from '../../src/libs/app/app-config';
import {
  APP_ENV,
  BACKEND_PATHS,
  TEST_DATABASE_NAME,
} from '../../src/libs/config';
import { loadAllowlistedEnv } from '../../src/libs/env/env-file';

/**
 * The isolated test database. Every helper re-checks the connected database name and throws
 * unless it is exactly `genimage_v2_test`, so tests can never touch genimage_v2 or others.
 */

const TEST_DATABASE_URL = 'TEST_DATABASE_URL';

/** TEST_DATABASE_URL, else DATABASE_URL with the database name swapped. */
export function testDatabaseUrl(): string {
  const env = loadAllowlistedEnv(
    BACKEND_PATHS.ENV_FILE,
    [TEST_DATABASE_URL, APP_ENV.DATABASE_URL],
    process.env,
  );
  const explicit = env[TEST_DATABASE_URL];
  if (explicit) {
    return explicit;
  }
  const base = env[APP_ENV.DATABASE_URL];
  if (!base) {
    throw new Error('Set TEST_DATABASE_URL or DATABASE_URL to run DB tests.');
  }
  return withDatabaseName(base, TEST_DATABASE_NAME);
}

export async function assertTestDatabase(pool: Pool): Promise<void> {
  const name = await currentDatabaseName(pool);
  if (name !== TEST_DATABASE_NAME) {
    throw new Error(
      `Refusing to run tests against "${name}"; only ${TEST_DATABASE_NAME} is allowed.`,
    );
  }
}

export class TestDatabase {
  private constructor(
    readonly url: string,
    readonly pool: Pool,
  ) {}

  static async open(): Promise<TestDatabase> {
    const url = testDatabaseUrl();
    const pool = new Pool({ connectionString: url, max: 2 });
    try {
      await assertTestDatabase(pool);
      await applyMigrations(url, { expectedDatabase: TEST_DATABASE_NAME });
    } catch (error) {
      await pool.end();
      throw error;
    }
    return new TestDatabase(url, pool);
  }

  async reset(): Promise<void> {
    await assertTestDatabase(this.pool);
    await this.pool.query('TRUNCATE generations, assets');
  }

  async generationRow(id: string): Promise<Record<string, unknown>> {
    const result = await this.pool.query<Record<string, unknown>>(
      'select * from generations where id = $1',
      [id],
    );
    return result.rows[0];
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
