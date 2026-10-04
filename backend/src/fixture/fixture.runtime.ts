import {
  APP_ENV,
  APP_ENV_NAMES,
  BACKEND_PATHS,
  FIXTURE,
  OPENAI,
  TEST_DATABASE_NAME,
} from '../libs/config';
import { parseAppConfig, withDatabaseName } from '../libs/app/app-config';
import { AppConfigError } from '../libs/app/errors/app-config.error';
import { loadAllowlistedEnv } from '../libs/env/env-file';
import { parseImageSize } from '../libs/openai/openai-config';
import type { AppRuntime } from '../libs/types/app.types';
import type { OpenAIConfig } from '../libs/types/openai.types';
import type { RuntimeSource } from '../app.runtime';
import {
  DEFAULT_FIXTURE_DELAYS,
  FixtureDelays,
  FixtureOpenAIClient,
} from './fixture-openai.client';

/**
 * Fixture mode: same app, the labeled fake OpenAI client, the isolated test database and a
 * separate storage root. OpenAI env names are never read from .env or the process.
 */

export function fixtureOpenAIConfig(): OpenAIConfig {
  const size = parseImageSize(FIXTURE.IMAGE_SIZE);
  if (!size.ok) {
    throw new Error('Fixture image size is invalid');
  }
  return {
    apiKey: null,
    settings: {
      promptModel: FIXTURE.PROMPT_MODEL,
      imageModel: FIXTURE.IMAGE_MODEL,
      imageSize: size.size,
      imageQuality: FIXTURE.IMAGE_QUALITY,
      timeoutMs: OPENAI.DEFAULT_TIMEOUT_MS,
    },
    readiness: { ready: true, missing: [], invalid: [] },
  };
}

export function loadFixtureRuntime(
  source: RuntimeSource = {
    envFile: BACKEND_PATHS.ENV_FILE,
    processEnv: process.env,
  },
  delays: FixtureDelays = DEFAULT_FIXTURE_DELAYS,
): AppRuntime {
  const env = loadAllowlistedEnv(
    source.envFile,
    APP_ENV_NAMES,
    source.processEnv,
  );
  const databaseUrl = env[APP_ENV.DATABASE_URL];
  if (!databaseUrl) {
    throw new AppConfigError([`${APP_ENV.DATABASE_URL} is required`]);
  }
  const config = parseAppConfig({
    ...env,
    [APP_ENV.DATABASE_URL]: withDatabaseName(databaseUrl, TEST_DATABASE_NAME),
    [APP_ENV.LOCAL_STORAGE_ROOT]: BACKEND_PATHS.FIXTURE_STORAGE_ROOT,
  });
  return {
    mode: 'fixture',
    config,
    openai: {
      config: fixtureOpenAIConfig(),
      client: new FixtureOpenAIClient(delays),
    },
  };
}
