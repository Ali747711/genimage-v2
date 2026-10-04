import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

export const DATABASE_URL = Symbol('DATABASE_URL');

export type AppDatabase = NodePgDatabase<typeof schema>;

/** Small pool for one local operator; one generation runs at a time. */
const POOL_SIZE = 5;

/** Owns the pg pool and the Drizzle instance. Repositories are the only callers. */
@Injectable()
export class DatabaseService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;
  readonly db: AppDatabase;

  constructor(@Inject(DATABASE_URL) databaseUrl: string) {
    this.pool = new Pool({ connectionString: databaseUrl, max: POOL_SIZE });
    // An idle client error must not crash the process; the next query reports it.
    this.pool.on('error', (error) =>
      this.logger.error(`Idle database client failed: ${error.name}`),
    );
    this.db = drizzle({ client: this.pool, schema });
  }

  /** Fails boot early when the database is unreachable; logs only its name. */
  async onModuleInit(): Promise<void> {
    this.logger.log(`Connected to database "${await this.currentDatabase()}"`);
  }

  async currentDatabase(): Promise<string> {
    const result = await this.pool.query<{ name: string }>(
      'select current_database() as name',
    );
    return result.rows[0].name;
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
