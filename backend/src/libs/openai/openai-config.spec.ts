import { OPENAI_ENV } from '../config';
import {
  loadOpenAIConfig,
  parseImageSize,
  readOpenAISettings,
} from './openai-config';

const SECRET = 'sk-proj-super-secret-value';

const fullEnv: Record<string, string> = {
  OPENAI_API_KEY: SECRET,
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
  OPENAI_IMAGE_SIZE: '1024x1280',
  OPENAI_IMAGE_QUALITY: 'high',
  OPENAI_TIMEOUT_MS: '',
};

describe('parseImageSize', () => {
  it.each(['1024x1280', '1024x1536', '1536x864', '3840x2160', '2160x3840'])(
    'accepts documented size %s',
    (value) => {
      const result = parseImageSize(value);
      expect(result.ok).toBe(true);
    },
  );

  it('returns width, height and the canonical value', () => {
    expect(parseImageSize('1024x1280')).toEqual({
      ok: true,
      size: { width: 1024, height: 1280, value: '1024x1280' },
    });
  });

  it.each([
    ['1000x1280', 'multiple of 16'],
    ['512x512', 'pixels'],
    ['4000x1600', 'edge'],
    ['512x2048', 'aspect ratio'],
    ['3840x2176', 'pixels'],
    ['abc', 'WIDTHxHEIGHT'],
    ['1024X1280', 'WIDTHxHEIGHT'],
    ['auto', 'WIDTHxHEIGHT'],
    ['0x0', 'WIDTHxHEIGHT'],
  ])('rejects %s (%s)', (value, reason) => {
    const result = parseImageSize(value);
    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.reason).toContain(reason);
  });
});

describe('loadOpenAIConfig', () => {
  it('is not ready (and does not throw) when everything is missing', () => {
    const config = loadOpenAIConfig({});
    expect(config.readiness.ready).toBe(false);
    expect(config.readiness.missing).toEqual([
      'OPENAI_API_KEY',
      'OPENAI_PROMPT_MODEL',
      'OPENAI_IMAGE_MODEL',
    ]);
    expect(config.settings).toBeNull();
    expect(config.apiKey).toBeNull();
  });

  it('loads a complete env with defaults for blank optional values', () => {
    const config = loadOpenAIConfig(fullEnv);
    expect(config.readiness).toEqual({ ready: true, missing: [], invalid: [] });
    expect(config.apiKey).toBe(SECRET);
    expect(config.settings).toEqual({
      promptModel: 'gpt-6-luna',
      imageModel: 'gpt-image-2.5-sunburst',
      imageSize: { width: 1024, height: 1280, value: '1024x1280' },
      imageQuality: 'high',
      timeoutMs: 300_000,
    });
  });

  it('applies size and quality defaults when unset', () => {
    const config = loadOpenAIConfig({
      ...fullEnv,
      OPENAI_IMAGE_SIZE: '',
      OPENAI_IMAGE_QUALITY: '  ',
    });
    expect(config.settings?.imageSize.value).toBe('1024x1280');
    expect(config.settings?.imageQuality).toBe('high');
  });

  it('treats a whitespace-only key as missing', () => {
    const config = loadOpenAIConfig({ ...fullEnv, OPENAI_API_KEY: '   ' });
    expect(config.readiness).toEqual({
      ready: false,
      missing: ['OPENAI_API_KEY'],
      invalid: [],
    });
    expect(config.apiKey).toBeNull();
    expect(config.settings).not.toBeNull();
  });

  it.each([
    ['OPENAI_IMAGE_QUALITY', 'ultra'],
    ['OPENAI_IMAGE_SIZE', '1000x1000'],
    ['OPENAI_TIMEOUT_MS', '-5'],
    ['OPENAI_TIMEOUT_MS', 'soon'],
    ['OPENAI_TIMEOUT_MS', '99999999'],
  ])('reports invalid %s=%s by name only', (name, value) => {
    const config = loadOpenAIConfig({ ...fullEnv, [name]: value });
    expect(config.readiness.ready).toBe(false);
    expect(config.readiness.invalid).toEqual([name]);
    expect(config.settings).toBeNull();
    expect(JSON.stringify(config.readiness)).not.toContain(value);
  });

  it('accepts every documented quality value', () => {
    for (const quality of ['low', 'medium', 'high', 'xhigh', 'max', 'auto']) {
      const config = loadOpenAIConfig({
        ...fullEnv,
        OPENAI_IMAGE_QUALITY: quality,
      });
      expect(config.settings?.imageQuality).toBe(quality);
    }
  });

  it('never puts the key into readiness output', () => {
    const config = loadOpenAIConfig(fullEnv);
    expect(JSON.stringify(config.readiness)).not.toContain(SECRET);
    expect(JSON.stringify(config.settings)).not.toContain(SECRET);
  });
});

describe('readOpenAISettings', () => {
  it('never touches OPENAI_API_KEY', () => {
    const guarded = new Proxy(fullEnv, {
      get(target, property: string) {
        if (property === OPENAI_ENV.API_KEY) {
          throw new Error('OPENAI_API_KEY was read');
        }
        return target[property];
      },
    });
    const result = readOpenAISettings(guarded);
    expect(result.settings?.promptModel).toBe('gpt-6-luna');
    expect(result.missing).toEqual([]);
  });

  it('lists missing models without crashing', () => {
    const result = readOpenAISettings({ OPENAI_IMAGE_SIZE: '1024x1280' });
    expect(result.settings).toBeNull();
    expect(result.missing).toEqual([
      'OPENAI_PROMPT_MODEL',
      'OPENAI_IMAGE_MODEL',
    ]);
  });
});
