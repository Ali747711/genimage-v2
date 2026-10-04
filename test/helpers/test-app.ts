import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { INestApplication, LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { DatabaseService } from '../../src/database/database.service';
import { GenerationRunnerService } from '../../src/generations/generation-runner.service';
import { databaseNameOf } from '../../src/libs/app/app-config';
import { TEST_DATABASE_NAME } from '../../src/libs/config';
import type { AppMode } from '../../src/libs/enums/generation.enum';
import { loadOpenAIConfig } from '../../src/libs/openai/openai-config';
import type {
  AppOpenAIRuntime,
  AppRuntime,
} from '../../src/libs/types/app.types';
import type { OpenAIClientLike } from '../../src/libs/types/openai.types';
import { testDatabaseUrl } from './test-database';

export const TEST_ORIGIN = 'http://127.0.0.1:5173';
export const SENTINEL_API_KEY = 'sk-sentinel-DO-NOT-LEAK-0123456789';

/** Captures every Nest log line so tests can assert nothing secret was logged. */
export class CaptureLogger implements LoggerService {
  readonly lines: string[] = [];

  private push(level: string, message: unknown, rest: unknown[]): void {
    this.lines.push(
      [level, message, ...rest].map((part) => String(part)).join(' '),
    );
  }

  log(message: unknown, ...rest: unknown[]): void {
    this.push('log', message, rest);
  }
  error(message: unknown, ...rest: unknown[]): void {
    this.push('error', message, rest);
  }
  warn(message: unknown, ...rest: unknown[]): void {
    this.push('warn', message, rest);
  }
  debug(message: unknown, ...rest: unknown[]): void {
    this.push('debug', message, rest);
  }
  verbose(message: unknown, ...rest: unknown[]): void {
    this.push('verbose', message, rest);
  }
}

/** Ready OpenAI settings with the sentinel key and an injected (fake) client. */
export function readyOpenAI(
  client: OpenAIClientLike,
  overrides: Record<string, string> = {},
): AppOpenAIRuntime {
  return {
    config: loadOpenAIConfig({
      OPENAI_API_KEY: SENTINEL_API_KEY,
      OPENAI_PROMPT_MODEL: 'gpt-test-prompt',
      OPENAI_IMAGE_MODEL: 'gpt-test-image',
      OPENAI_IMAGE_SIZE: '1024x1280',
      OPENAI_IMAGE_QUALITY: 'high',
      ...overrides,
    }),
    client,
  };
}

export function notConfiguredOpenAI(): AppOpenAIRuntime {
  return { config: loadOpenAIConfig({}), client: null };
}

export interface TestAppOptions {
  readonly openai: AppOpenAIRuntime;
  readonly mode?: AppMode;
  readonly storageRoot?: string;
}

export interface TestApp {
  readonly app: INestApplication;
  readonly runtime: AppRuntime;
  readonly logger: CaptureLogger;
  readonly runner: GenerationRunnerService;
  http(): ReturnType<typeof request>;
  close(options?: { keepStorage?: boolean }): Promise<void>;
}

export async function createTestApp(options: TestAppOptions): Promise<TestApp> {
  const databaseUrl = testDatabaseUrl();
  if (databaseNameOf(databaseUrl) !== TEST_DATABASE_NAME) {
    throw new Error('Test apps may only use the genimage_v2_test database.');
  }
  const storageRoot =
    options.storageRoot ?? (await mkdtemp(join(tmpdir(), 'genimage-v2-e2e-')));
  const runtime: AppRuntime = {
    mode: options.mode ?? 'api',
    config: {
      databaseUrl,
      databaseName: TEST_DATABASE_NAME,
      host: '127.0.0.1',
      port: 0,
      storageRoot,
      allowedOrigins: [TEST_ORIGIN, 'http://localhost:5173'],
    },
    openai: options.openai,
  };
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register(runtime)],
  }).compile();
  const logger = new CaptureLogger();
  const app = moduleRef.createNestApplication<NestExpressApplication>({
    logger,
  });
  configureApp(app, runtime);
  await app.init();
  if (
    (await app.get(DatabaseService).currentDatabase()) !== TEST_DATABASE_NAME
  ) {
    await app.close();
    throw new Error('Test app connected to the wrong database.');
  }
  const runner = app.get(GenerationRunnerService);
  return {
    app,
    runtime,
    logger,
    runner,
    http: () => request(app.getHttpServer()),
    close: async ({ keepStorage = false } = {}) => {
      await runner.whenIdle();
      await app.close();
      if (!keepStorage) {
        await rm(storageRoot, { recursive: true, force: true });
      }
    },
  };
}
