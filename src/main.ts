import { loadApiRuntime } from './app.runtime';
import { startApp } from './app.setup';

/** Real mode: configured OpenAI account, or `not_configured`. Never falls back to fixtures. */
async function bootstrap(): Promise<void> {
  await startApp(loadApiRuntime());
}

bootstrap().catch((error: unknown) => {
  process.stderr.write(
    `API failed to start: ${error instanceof Error ? error.message : 'unknown error'}\n`,
  );
  process.exit(1);
});
