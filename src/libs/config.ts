/**
 * Measured or documented constants. Each group names its source.
 * Env access lives in libs/openai/openai-config.ts; this file holds values only.
 */

/** Env variable names read by the OpenAI integration. Only API_KEY is secret. */
export const OPENAI_ENV = {
  API_KEY: 'OPENAI_API_KEY',
  PROMPT_MODEL: 'OPENAI_PROMPT_MODEL',
  IMAGE_MODEL: 'OPENAI_IMAGE_MODEL',
  IMAGE_SIZE: 'OPENAI_IMAGE_SIZE',
  IMAGE_QUALITY: 'OPENAI_IMAGE_QUALITY',
  TIMEOUT_MS: 'OPENAI_TIMEOUT_MS',
} as const;

/** Non-secret env names; the dry-run spike reads only these. */
export const OPENAI_PUBLIC_ENV_NAMES = [
  OPENAI_ENV.PROMPT_MODEL,
  OPENAI_ENV.IMAGE_MODEL,
  OPENAI_ENV.IMAGE_SIZE,
  OPENAI_ENV.IMAGE_QUALITY,
  OPENAI_ENV.TIMEOUT_MS,
] as const;

/** Call settings. Sources: PRD v2 §6/§7/§9.2 and openai SDK 7.27.0 type docs (checked 2026-10-04). */
export const OPENAI = {
  /** Node fetch (undici) enforces a ~300 s headers timeout regardless of a larger SDK timeout. */
  DEFAULT_TIMEOUT_MS: 300_000,
  MAX_TIMEOUT_MS: 1_800_000,
  /** PRD §9.2: never retry provider calls automatically. */
  MAX_RETRIES: 0,
  DEFAULT_IMAGE_SIZE: '1024x1280',
  DEFAULT_IMAGE_QUALITY: 'high',
  IMAGE_QUALITIES: ['low', 'medium', 'high', 'xhigh', 'max', 'auto'],
  IMAGE_OUTPUT_FORMAT: 'png',
  IMAGE_BACKGROUND: 'opaque',
  IMAGE_COUNT: 1,
  /** GPT image models accept prompts up to 32,000 characters. */
  IMAGE_PROMPT_MAX_CHARS: 32_000,
  PROMPT_REASONING_EFFORT: 'medium',
  /** Includes reasoning tokens; hitting it makes the response `incomplete`, which fails the run. */
  PROMPT_MAX_OUTPUT_TOKENS: 16_000,
  PROMPT_IMAGE_DETAIL: 'high',
  STRUCTURED_OUTPUT_NAME: 'prepared_prompt',
} as const;

/** Custom-size rules for gpt-image-2.5 models (image-generation guide, checked 2026-10-04). */
export const IMAGE_SIZE_RULES = {
  MULTIPLE_OF: 16,
  MIN_ASPECT_RATIO: 1 / 3,
  MAX_ASPECT_RATIO: 3,
  MAX_EDGE_PX: 3840,
  MIN_PIXELS: 655_360,
  MAX_PIXELS: 8_294_400,
} as const;

/** PRD §5.1 seller field limits (JavaScript string length). */
export const SELLER_INPUT_LIMITS = {
  PRODUCT_NAME_MAX: 120,
  PRODUCT_DETAILS_MAX: 1500,
  EXACT_TEXT_MAX: 400,
  CREATIVE_INSTRUCTIONS_MAX: 1500,
} as const;

/** Bounds applied locally to the prompt model's structured output. */
export const PREPARED_PROMPT_LIMITS = {
  GENERATION_PROMPT_MAX: 8000,
  CONCEPT_SUMMARY_MAX: 1000,
  WARNINGS_MAX_ITEMS: 10,
  WARNING_MAX: 500,
} as const;

/** Delimiters around the verbatim seller copy; seller text may not contain them. */
export const EXACT_COPY_MARKERS = {
  START: '<<<EXACT_COPY',
  END: 'EXACT_COPY>>>',
} as const;

/** PRD §5.1 input image defaults. */
export const INPUT_IMAGE_LIMITS = {
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  MAX_COMBINED_BYTES: 20 * 1024 * 1024,
  MAX_PIXELS: 30_000_000,
} as const;
