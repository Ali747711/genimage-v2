import { startApp } from './app.setup';
import { applyMigrations } from './database/database-migrations';
import { loadFixtureRuntime } from './fixture/fixture.runtime';
import { TEST_DATABASE_NAME } from './libs/config';

/**
 * Labeled fixture mode for UI wiring: fake OpenAI client, `genimage_v2_test` database
 * (migrated here; refused if the name differs) and `.data-fixture/` storage.
 */
async function bootstrapFixture(): Promise<void> {
  const runtime = loadFixtureRuntime();
  await applyMigrations(runtime.config.databaseUrl, {
    expectedDatabase: TEST_DATABASE_NAME,
  });
  await startApp(runtime);
}

bootstrapFixture().catch((error: unknown) => {
  process.stderr.write(
    `Fixture API failed to start: ${error instanceof Error ? error.message : 'unknown error'}\n`,
  );
  process.exit(1);
});
