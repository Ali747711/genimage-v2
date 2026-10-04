import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { uuidParamPipe } from '../http/uuid-param.pipe';
import { UPLOAD_LIMITS } from '../libs/config';
import { contentDisposition } from '../libs/storage/file-names';
import type { AssetView } from '../libs/types/asset.types';
import { AssetsService } from './assets.service';

/** Memory upload: one file part and the role field, nothing else (PRD §5.1). */
const UPLOAD_OPTIONS = {
  limits: {
    fileSize: UPLOAD_LIMITS.MAX_FILE_BYTES,
    files: UPLOAD_LIMITS.FILES,
    fields: UPLOAD_LIMITS.FIELDS,
    parts: UPLOAD_LIMITS.PARTS,
    fieldNameSize: UPLOAD_LIMITS.FIELD_NAME_BYTES,
    fieldSize: UPLOAD_LIMITS.FIELD_VALUE_BYTES,
    headerPairs: UPLOAD_LIMITS.HEADER_PAIRS,
  },
};

@Controller('assets')
export class AssetsController {
  constructor(private readonly assets: AssetsService) {}

  @Post()
  @UseInterceptors(FileInterceptor(UPLOAD_LIMITS.FILE_FIELD, UPLOAD_OPTIONS))
  upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() fields: Record<string, unknown> | undefined,
  ): Promise<AssetView> {
    return this.assets.upload(file?.buffer, fields);
  }

  @Get(':id')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  async serve(
    @Param('id', uuidParamPipe()) id: string,
  ): Promise<StreamableFile> {
    const file = await this.assets.getFile(id);
    return new StreamableFile(file.bytes, {
      type: file.mimeType,
      disposition: contentDisposition('inline', file.fileName),
      length: file.bytes.length,
    });
  }
}
