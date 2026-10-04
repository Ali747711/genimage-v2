import OpenAI from 'openai';

import { OPENAI } from '../libs/config';
import type { OpenAIConfig } from '../libs/types/openai.types';

/** Injection tokens and the single place an OpenAI SDK client is constructed. */
export const OPENAI_CONFIG = Symbol('OPENAI_CONFIG');
export const OPENAI_CLIENT = Symbol('OPENAI_CLIENT');

/** Automatic retries are disabled: a retried paid call could be billed twice (PRD §9.2). */
export function createOpenAIClient(apiKey: string, timeoutMs: number): OpenAI {
  return new OpenAI({
    apiKey,
    maxRetries: OPENAI.MAX_RETRIES,
    timeout: timeoutMs,
  });
}

/** Returns null when not ready, so the app can boot without OpenAI settings. */
export function createOpenAIClientFromConfig(
  config: OpenAIConfig,
): OpenAI | null {
  if (!config.readiness.ready || !config.apiKey || !config.settings) {
    return null;
  }
  return createOpenAIClient(config.apiKey, config.settings.timeoutMs);
}
