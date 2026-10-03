import { Module } from '@nestjs/common';

import { loadOpenAIConfig } from '../libs/openai/openai-config';
import type { OpenAIConfig } from '../libs/types/openai.types';
import {
  createOpenAIClientFromConfig,
  OPENAI_CLIENT,
  OPENAI_CONFIG,
} from './openai.client';
import { OpenAIService } from './openai.service';

/** Config is read once at boot; missing settings yield a not-ready service, not a crash. */
@Module({
  providers: [
    {
      provide: OPENAI_CONFIG,
      useFactory: (): OpenAIConfig => loadOpenAIConfig(process.env),
    },
    {
      provide: OPENAI_CLIENT,
      inject: [OPENAI_CONFIG],
      useFactory: createOpenAIClientFromConfig,
    },
    OpenAIService,
  ],
  exports: [OpenAIService],
})
export class OpenAIModule {}
