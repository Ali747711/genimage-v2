import { type DynamicModule, Module } from '@nestjs/common';

import type { AppOpenAIRuntime } from '../libs/types/app.types';
import { OPENAI_CLIENT, OPENAI_CONFIG } from './openai.client';
import { OpenAIService } from './openai.service';

/**
 * Config and client are decided once at boot by the entrypoint: main.ts builds the real
 * SDK client (or none when not ready); main.fixture.ts injects the labeled fake.
 * Registered once in AppModule and global, so every consumer shares that one client.
 */
@Module({})
export class OpenAIModule {
  static forRoot(runtime: AppOpenAIRuntime): DynamicModule {
    return {
      module: OpenAIModule,
      global: true,
      providers: [
        { provide: OPENAI_CONFIG, useValue: runtime.config },
        { provide: OPENAI_CLIENT, useValue: runtime.client },
        OpenAIService,
      ],
      exports: [OpenAIService],
    };
  }
}
