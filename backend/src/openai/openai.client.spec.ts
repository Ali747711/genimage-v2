import OpenAI from 'openai';

import { loadOpenAIConfig } from '../libs/openai/openai-config';
import {
  createOpenAIClient,
  createOpenAIClientFromConfig,
} from './openai.client';

const readyEnv = {
  OPENAI_API_KEY: 'sk-test-not-a-real-key',
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
  OPENAI_TIMEOUT_MS: '120000',
};

describe('createOpenAIClient', () => {
  it('disables automatic retries and applies the timeout', () => {
    const client = createOpenAIClient('sk-test-not-a-real-key', 45_000);
    expect(client).toBeInstanceOf(OpenAI);
    expect(client.maxRetries).toBe(0);
    expect(client.timeout).toBe(45_000);
  });
});

describe('createOpenAIClientFromConfig', () => {
  it('builds a no-retry client from a ready config', () => {
    const client = createOpenAIClientFromConfig(loadOpenAIConfig(readyEnv));
    expect(client).toBeInstanceOf(OpenAI);
    expect(client?.maxRetries).toBe(0);
    expect(client?.timeout).toBe(120_000);
  });

  it.each([
    ['no key', { ...readyEnv, OPENAI_API_KEY: '' }],
    ['no prompt model', { ...readyEnv, OPENAI_PROMPT_MODEL: '' }],
    ['invalid size', { ...readyEnv, OPENAI_IMAGE_SIZE: '10x10' }],
  ])('returns null when not ready (%s)', (_label, env) => {
    expect(createOpenAIClientFromConfig(loadOpenAIConfig(env))).toBeNull();
  });
});
