import { z } from 'zod';

import { IMAGE_SIZE_RULES, OPENAI, OPENAI_ENV } from '../config';
import type {
  ImageSize,
  OpenAIConfig,
  OpenAISettingsResult,
} from '../types/openai.types';

/**
 * Reads OpenAI settings from an env-like object. Missing or invalid values make the
 * integration "not ready" instead of crashing boot; readiness lists env names, never values.
 */

type EnvLike = Readonly<Record<string, string | undefined>>;

export type ImageSizeResult =
  | { readonly ok: true; readonly size: ImageSize }
  | { readonly ok: false; readonly reason: string };

const SIZE_PATTERN = /^([1-9]\d{0,4})x([1-9]\d{0,4})$/;

/** Validates a `WIDTHxHEIGHT` size against the documented gpt-image-2.5 rules. */
export function parseImageSize(value: string): ImageSizeResult {
  const match = SIZE_PATTERN.exec(value);
  if (!match) {
    return { ok: false, reason: 'size must be WIDTHxHEIGHT, e.g. 1024x1280' };
  }
  const width = Number(match[1]);
  const height = Number(match[2]);
  const rules = IMAGE_SIZE_RULES;
  const ratio = width / height;
  const pixels = width * height;
  if (width % rules.MULTIPLE_OF !== 0 || height % rules.MULTIPLE_OF !== 0) {
    return { ok: false, reason: `width and height must be a multiple of 16` };
  }
  if (ratio < rules.MIN_ASPECT_RATIO || ratio > rules.MAX_ASPECT_RATIO) {
    return { ok: false, reason: 'aspect ratio must be between 1:3 and 3:1' };
  }
  if (Math.max(width, height) > rules.MAX_EDGE_PX) {
    return { ok: false, reason: 'longest edge must be at most 3840 px' };
  }
  if (pixels < rules.MIN_PIXELS || pixels > rules.MAX_PIXELS) {
    return { ok: false, reason: 'total pixels must be 655,360–8,294,400' };
  }
  return { ok: true, size: { width, height, value: `${width}x${height}` } };
}

const SettingsEnvSchema = z.object({
  [OPENAI_ENV.PROMPT_MODEL]: z.string().max(200).optional(),
  [OPENAI_ENV.IMAGE_MODEL]: z.string().max(200).optional(),
  [OPENAI_ENV.IMAGE_SIZE]: z
    .string()
    .refine((value) => parseImageSize(value).ok)
    .default(OPENAI.DEFAULT_IMAGE_SIZE),
  [OPENAI_ENV.IMAGE_QUALITY]: z
    .enum(OPENAI.IMAGE_QUALITIES)
    .default(OPENAI.DEFAULT_IMAGE_QUALITY),
  [OPENAI_ENV.TIMEOUT_MS]: z.coerce
    .number()
    .int()
    .positive()
    .max(OPENAI.MAX_TIMEOUT_MS)
    .default(OPENAI.DEFAULT_TIMEOUT_MS),
});

const REQUIRED_SETTING_NAMES = [
  OPENAI_ENV.PROMPT_MODEL,
  OPENAI_ENV.IMAGE_MODEL,
] as const;

/** Blank and whitespace-only values count as unset. */
function readValue(env: EnvLike, name: string): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

/** Reads only the non-secret settings; never accesses OPENAI_API_KEY. */
export function readOpenAISettings(env: EnvLike): OpenAISettingsResult {
  const names = Object.keys(SettingsEnvSchema.shape);
  const raw = Object.fromEntries(
    names.map((name) => [name, readValue(env, name)]),
  );
  const parsed = SettingsEnvSchema.safeParse(raw);
  const invalid = parsed.success
    ? []
    : [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
  const missing = REQUIRED_SETTING_NAMES.filter(
    (name) => raw[name] === undefined,
  );
  if (!parsed.success || missing.length > 0) {
    return { settings: null, missing, invalid };
  }
  const data = parsed.data;
  const size = parseImageSize(data[OPENAI_ENV.IMAGE_SIZE]);
  if (!size.ok) {
    return { settings: null, missing, invalid: [OPENAI_ENV.IMAGE_SIZE] };
  }
  return {
    settings: {
      promptModel: data[OPENAI_ENV.PROMPT_MODEL] ?? '',
      imageModel: data[OPENAI_ENV.IMAGE_MODEL] ?? '',
      imageSize: size.size,
      imageQuality: data[OPENAI_ENV.IMAGE_QUALITY],
      timeoutMs: data[OPENAI_ENV.TIMEOUT_MS],
    },
    missing: [],
    invalid: [],
  };
}

/** Full config including the key. Load once at boot (or once per CLI run). */
export function loadOpenAIConfig(env: EnvLike): OpenAIConfig {
  const apiKey = readValue(env, OPENAI_ENV.API_KEY) ?? null;
  const result = readOpenAISettings(env);
  const missing = [...(apiKey ? [] : [OPENAI_ENV.API_KEY]), ...result.missing];
  return {
    settings: result.settings,
    apiKey,
    readiness: {
      ready: missing.length === 0 && result.invalid.length === 0,
      missing,
      invalid: result.invalid,
    },
  };
}
