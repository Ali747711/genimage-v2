import { Module } from '@nestjs/common';

import { AssetsModule } from '../assets/assets.module';
import { GenerationRunnerService } from './generation-runner.service';
import { GenerationsController } from './generations.controller';
import { GenerationsRepository } from './generations.repository';
import { GenerationsService } from './generations.service';

/** OpenAIService comes from the global OpenAIModule registered once in AppModule. */
@Module({
  imports: [AssetsModule],
  controllers: [GenerationsController],
  providers: [
    GenerationsService,
    GenerationRunnerService,
    GenerationsRepository,
  ],
  exports: [GenerationsService],
})
export class GenerationsModule {}
