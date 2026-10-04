import {
  APP_ENV_NAMES,
  BACKEND_PATHS,
  OPENAI_ENV,
  OPENAI_PUBLIC_ENV_NAMES,
} from './libs/config';
import { parseAppConfig } from './libs/app/app-config';
import { loadAllowlistedEnv } from './libs/env/env-file';
import { loadOpenAIConfig } from './libs/openai/openai-config';
import type { AppRuntime } from './libs/types/app.types';
import { createOpenAIClientFromConfig } from './openai/openai.client';

type EnvLike = Readonly<Record<string, string | undefined>>;

export interface RuntimeSource {
  readonly envFile: string;
  readonly processEnv: EnvLike;
}

const API_ENV_NAMES = [
  ...APP_ENV_NAMES,
  ...OPENAI_PUBLIC_ENV_NAMES,
  OPENAI_ENV.API_KEY,
];

/**
 * Real mode: reads only allowlisted names from .env (process env wins) and builds the real
 * SDK client only when every OpenAI setting is valid. Never falls back to fixtures.
 */
export function loadApiRuntime(
  source: RuntimeSource = {
    envFile: BACKEND_PATHS.ENV_FILE,
    processEnv: process.env,
  },
): AppRuntime {
  const env = loadAllowlistedEnv(
    source.envFile,
    API_ENV_NAMES,
    source.processEnv,
  );
  const openaiConfig = loadOpenAIConfig(env);
  return {
    mode: 'api',
    config: parseAppConfig(env),
    openai: {
      config: openaiConfig,
      client: createOpenAIClientFromConfig(openaiConfig),
    },
  };
}
