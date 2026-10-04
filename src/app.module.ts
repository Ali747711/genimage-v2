import { type DynamicModule, Module } from '@nestjs/common';

import { APP_RUNTIME } from './app.tokens';
import { AssetsModule } from './assets/assets.module';
import { DatabaseModule } from './database/database.module';
import { GenerationsModule } from './generations/generations.module';
import type { AppRuntime } from './libs/types/app.types';
import { OpenAIModule } from './openai/openai.module';
import { PublicConfigModule } from './public-config/public-config.module';

/** Root: the boot-time runtime, the database, OpenAI and every feature module. */
@Module({})
export class AppModule {
  static register(runtime: AppRuntime): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        DatabaseModule.forRoot(runtime.config.databaseUrl),
        OpenAIModule.forRoot(runtime.openai),
        AssetsModule,
        GenerationsModule,
        PublicConfigModule,
      ],
      providers: [{ provide: APP_RUNTIME, useValue: runtime }],
      exports: [APP_RUNTIME],
    };
  }
}
