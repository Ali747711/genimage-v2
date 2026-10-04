import type { AppMode } from '../enums/generation.enum';
import type { OpenAIClientLike, OpenAIConfig } from './openai.types';

/** Validated process configuration (PRD §9.3). Holds no OpenAI key. */
export interface AppConfig {
  readonly databaseUrl: string;
  readonly databaseName: string;
  /** Always a loopback address; boot fails otherwise. */
  readonly host: string;
  readonly port: number;
  /** Absolute path of the image storage root. */
  readonly storageRoot: string;
  /** Exact origins allowed to send mutating requests. */
  readonly allowedOrigins: readonly string[];
}

export interface AppOpenAIRuntime {
  readonly config: OpenAIConfig;
  readonly client: OpenAIClientLike | null;
}

/** Everything one process needs, decided once at boot by main.ts or main.fixture.ts. */
export interface AppRuntime {
  readonly mode: AppMode;
  readonly config: AppConfig;
  readonly openai: AppOpenAIRuntime;
}
