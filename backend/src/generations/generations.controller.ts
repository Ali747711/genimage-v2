import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpStatus,
  Param,
  Post,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';

import { uuidParamPipe } from '../http/uuid-param.pipe';
import { GENERATION } from '../libs/config';
import { contentDisposition } from '../libs/storage/file-names';
import type {
  GenerationView,
  LatestGenerationsView,
  SubmitGenerationResponse,
} from '../libs/types/generation.types';
import { GenerationsService } from './generations.service';

@Controller('generations')
export class GenerationsController {
  constructor(private readonly generations: GenerationsService) {}

  /** 202 for a new request, 200 for an idempotent replay of the same submission. */
  @Post()
  async create(
    @Headers('content-type') contentType: string | undefined,
    @Headers(GENERATION.IDEMPOTENCY_HEADER) idempotencyKey: string | undefined,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SubmitGenerationResponse> {
    const result = await this.generations.submit({
      contentType,
      idempotencyKey,
      body,
    });
    response.status(result.created ? HttpStatus.ACCEPTED : HttpStatus.OK);
    return result.body;
  }

  /** Registered before `:id` so "latest" is never parsed as an id. */
  @Get('latest')
  latest(): Promise<LatestGenerationsView> {
    return this.generations.getLatest();
  }

  @Get(':id')
  get(@Param('id', uuidParamPipe()) id: string): Promise<GenerationView> {
    return this.generations.getView(id);
  }

  @Get(':id/download')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'no-store')
  async download(
    @Param('id', uuidParamPipe()) id: string,
  ): Promise<StreamableFile> {
    const file = await this.generations.getDownload(id);
    return new StreamableFile(file.bytes, {
      type: file.mimeType,
      disposition: contentDisposition('attachment', file.fileName),
      length: file.bytes.length,
    });
  }
}
