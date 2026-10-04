import { type INestApplication, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { ApiExceptionFilter } from './http/api-exception.filter';
import { OriginGuard } from './http/origin.guard';
import { APP_DEFAULTS } from './libs/config';
import type { AppRuntime } from './libs/types/app.types';

/** HTTP behaviour shared by both entrypoints and the e2e tests. No CORS is enabled. */
export function configureApp(
  app: NestExpressApplication,
  runtime: AppRuntime,
): void {
  app.disable('x-powered-by');
  app.setGlobalPrefix(APP_DEFAULTS.GLOBAL_PREFIX);
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalGuards(new OriginGuard(runtime.config.allowedOrigins));
}

/** Boots the API on the configured loopback host and port. */
export async function startApp(runtime: AppRuntime): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.register(runtime),
  );
  configureApp(app, runtime);
  app.enableShutdownHooks();
  await app.listen(runtime.config.port, runtime.config.host);
  new Logger('Bootstrap').log(
    `API (${runtime.mode} mode) listening on http://${runtime.config.host}:${runtime.config.port}/${APP_DEFAULTS.GLOBAL_PREFIX}`,
  );
  return app;
}
