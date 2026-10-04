import { join, resolve } from 'node:path';

/**
 * Measured or documented constants. Each group names its source.
 * Env parsing lives in libs/openai/openai-config.ts and libs/app/app-config.ts.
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

/** PRD §5.1 seller field limits, counted in Unicode code points like the frontend (`[...s].length`). */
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

/** PRD §5.1 input image defaults, in binary units to match the frontend (10 MiB / 20 MiB). */
export const INPUT_IMAGE_LIMITS = {
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  MAX_COMBINED_BYTES: 20 * 1024 * 1024,
  MAX_PIXELS: 30_000_000,
} as const;

/** Multipart limits for POST /api/assets: one `file` part plus the `role` field. */
export const UPLOAD_LIMITS = {
  FILE_FIELD: 'file',
  MAX_FILE_BYTES: INPUT_IMAGE_LIMITS.MAX_FILE_BYTES,
  FILES: 1,
  FIELDS: 1,
  PARTS: 2,
  FIELD_NAME_BYTES: 32,
  FIELD_VALUE_BYTES: 64,
  HEADER_PAIRS: 50,
} as const;

/**
 * Backend folders, resolved from this file (src/libs or dist/libs) so the process cwd
 * never changes where data, migrations or gallery files are read.
 */
const BACKEND_ROOT = resolve(__dirname, '..', '..');

export const BACKEND_PATHS = {
  ROOT: BACKEND_ROOT,
  ENV_FILE: join(BACKEND_ROOT, '.env'),
  MIGRATIONS_DIR: join(BACKEND_ROOT, 'drizzle'),
  GALLERY_DIR: join(BACKEND_ROOT, 'gallery'),
  FIXTURE_STORAGE_ROOT: '.data-fixture',
} as const;

/** App env names (PRD §9.3). None of these is secret; DATABASE_URL may carry a password. */
export const APP_ENV = {
  DATABASE_URL: 'DATABASE_URL',
  API_HOST: 'API_HOST',
  API_PORT: 'API_PORT',
  LOCAL_STORAGE_ROOT: 'LOCAL_STORAGE_ROOT',
  ALLOWED_ORIGINS: 'ALLOWED_ORIGINS',
} as const;

export const APP_ENV_NAMES = Object.values(APP_ENV);

export const APP_DEFAULTS = {
  API_HOST: '127.0.0.1',
  API_PORT: 3001,
  LOCAL_STORAGE_ROOT: '.data',
  /** The Vite dev server (PRD §9.1); both loopback spellings a browser may use. */
  ALLOWED_ORIGINS: 'http://127.0.0.1:5173,http://localhost:5173',
  GLOBAL_PREFIX: 'api',
} as const;

/** The only database automated tests and fixture mode may touch (owner-approved). */
export const TEST_DATABASE_NAME = 'genimage_v2_test';

/** Storage sub-folders under LOCAL_STORAGE_ROOT. */
export const STORAGE_DIRS = {
  INPUTS: 'inputs',
  OUTPUTS: 'outputs',
  TEMP: 'tmp',
} as const;

/** Submission rules for POST /api/generations (PRD §9.2). */
export const GENERATION = {
  IDEMPOTENCY_HEADER: 'idempotency-key',
  /** Covers crypto.randomUUID() and similar opaque keys; no spaces or separators. */
  IDEMPOTENCY_KEY_PATTERN: /^[A-Za-z0-9_-]{16,128}$/,
  FINGERPRINT_VERSION: 'fp1',
  DOWNLOAD_FILE_PREFIX: 'genimage',
  GALLERY_ID_MAX: 64,
} as const;

/** Curated inspiration files (TODOs T1b): byte-identical copies of frontend/public/inspiration. */
export const INSPIRATION_GALLERY = [
  { id: 'perfume-roses', file: 'perfume-roses.png' },
  { id: 'beauty-flat-lay', file: 'beauty-flat-lay.jpg' },
  { id: 'oval-mirror', file: 'oval-mirror.jpg' },
  { id: 'diagonal-bottle', file: 'diagonal-bottle.jpg' },
  { id: 'circular-benefits', file: 'circular-benefits.jpg' },
  { id: 'plinth-lineup', file: 'plinth-lineup.jpg' },
  { id: 'fruit-cutting', file: 'fruit-cutting.jpg' },
  { id: 'stacked-cups', file: 'stacked-cups.jpg' },
] as const;

/** Labeled fixture mode: fake provider settings and stage delays so the UI can show each stage. */
export const FIXTURE = {
  PROMPT_MODEL: 'fixture-prompt-model',
  IMAGE_MODEL: 'fixture-image-model',
  IMAGE_SIZE: '1024x1280',
  IMAGE_QUALITY: 'high',
  PROMPT_DELAY_MS: 1500,
  IMAGE_DELAY_MS: 2500,
  SLOW_FACTOR: 6,
  /** Delay before the fake timeout fires; real timeouts take minutes. */
  TIMEOUT_DELAY_MS: 3000,
} as const;
