import { defineConfig } from 'drizzle-kit';

/**
 * Used only to generate SQL migrations (`npm run db:generate`). No credentials on purpose:
 * migrations are applied by `npm run db:migrate`, which logs the target database first.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
});
