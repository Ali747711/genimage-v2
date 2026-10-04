import { Module } from '@nestjs/common';

import { AssetStorageClient } from './asset-storage.client';
import { AssetsController } from './assets.controller';
import { AssetsRepository } from './assets.repository';
import { AssetsService } from './assets.service';
import { inspirationGalleryProvider } from './inspiration-gallery.provider';

@Module({
  controllers: [AssetsController],
  providers: [
    AssetsService,
    AssetsRepository,
    AssetStorageClient,
    inspirationGalleryProvider,
  ],
  exports: [AssetsService],
})
export class AssetsModule {}
