import { createHash, randomUUID } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';

import type { AssetRecord } from '../database/schema';
import { toAssetView, toSupportedMimeType } from '../libs/assets/asset-view';
import { STORAGE_DIRS } from '../libs/config';
import { describeDbError } from '../libs/database/pg-errors';
import { UploadAssetSchema } from '../libs/dto/assets/upload-asset.dto';
import type { AssetRole, AssetSource } from '../libs/enums/asset.enum';
import { ApiError } from '../libs/http/errors/api.error';
import { invalidRequest } from '../libs/http/request-checks';
import { ImageValidationError } from '../libs/image/errors/image-validation.error';
import { inspectInputImage } from '../libs/image/image-inspection';
import { normalizeOrientation } from '../libs/image/orientation';
import { StoragePathError } from '../libs/storage/errors/storage-path.error';
import { assetFileName, extensionFor } from '../libs/storage/file-names';
import type {
  AssetFile,
  AssetView,
  GalleryEntry,
} from '../libs/types/asset.types';
import type {
  InputImage,
  SupportedImageMimeType,
} from '../libs/types/image.types';
import type { GeneratedImage } from '../libs/types/openai.types';
import { AssetStorageClient, type StorageFolder } from './asset-storage.client';
import { AssetsRepository } from './assets.repository';
import {
  type GalleryCatalog,
  INSPIRATION_GALLERY_CATALOG,
} from './inspiration-gallery.provider';

interface StoredImage {
  readonly bytes: Buffer;
  readonly mimeType: SupportedImageMimeType;
  readonly width: number;
  readonly height: number;
}

interface AssetOrigin {
  readonly role: AssetRole;
  readonly source: AssetSource;
  readonly galleryId: string | null;
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function toUploadError(error: ImageValidationError): ApiError {
  switch (error.reason) {
    case 'too_large':
    case 'combined_too_large':
      return new ApiError(413, 'file_too_large', error.message);
    case 'too_many_pixels':
      return new ApiError(
        400,
        'too_many_pixels',
        'The image must be 30 megapixels or smaller.',
      );
    default:
      return new ApiError(400, error.reason, error.message);
  }
}

/** Structural check: fs errors are not `instanceof Error` in every runtime realm. */
function isMissingFile(error: unknown): boolean {
  return (
    error instanceof StoragePathError ||
    (typeof error === 'object' &&
      error !== null &&
      (error as { code?: unknown }).code === 'ENOENT')
  );
}

/**
 * Stored images: validated uploads, deduplicated gallery picks and generated outputs.
 * Bytes are decoded server-side; client MIME types and file names are ignored.
 */
@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(
    private readonly repository: AssetsRepository,
    private readonly storage: AssetStorageClient,
    @Inject(INSPIRATION_GALLERY_CATALOG)
    private readonly gallery: GalleryCatalog,
  ) {}

  async upload(bytes: Buffer | undefined, fields: unknown): Promise<AssetView> {
    const parsed = UploadAssetSchema.safeParse({ ...(fields ?? {}) });
    if (!parsed.success) {
      throw invalidRequest(
        parsed.error,
        'Choose the image role: product or inspiration.',
      );
    }
    if (!bytes) {
      throw new ApiError(
        400,
        'file_required',
        'Attach one image in the "file" field.',
      );
    }
    const image = await this.validateUpload(bytes);
    const record = await this.store(
      { role: parsed.data.role, source: 'upload', galleryId: null },
      image,
    );
    return toAssetView(record);
  }

  findAsset(id: string): Promise<AssetRecord | null> {
    return this.repository.findById(id);
  }

  findAssets(ids: readonly string[]): Promise<AssetRecord[]> {
    return this.repository.findByIds(ids);
  }

  galleryEntries(): GalleryEntry[] {
    return [...this.gallery.values()];
  }

  findGalleryEntry(galleryId: string): GalleryEntry | null {
    return this.gallery.get(galleryId) ?? null;
  }

  /** A gallery pick becomes (or reuses) an inspiration asset so generations reference IDs. */
  async resolveGalleryAsset(galleryId: string): Promise<AssetRecord> {
    const entry = this.findGalleryEntry(galleryId);
    if (!entry) {
      throw new ApiError(400, 'unknown_gallery_id', 'Unknown gallery image.');
    }
    const existing = await this.repository.findGalleryFile(
      entry.id,
      entry.sha256,
    );
    return (
      existing ??
      this.store(
        { role: 'inspiration', source: 'gallery', galleryId: entry.id },
        entry,
      )
    );
  }

  /** The stored bytes of an input, named by role only (no user file names reach OpenAI). */
  async readInputImage(record: AssetRecord): Promise<InputImage> {
    const mimeType = toSupportedMimeType(record.mimeType);
    return {
      bytes: await this.storage.read(record.relativePath),
      filename: `${record.role}.${extensionFor(mimeType)}`,
      mimeType,
    };
  }

  /** Writes the file first; if the row insert fails the file is kept and its path logged. */
  async saveGeneratedOutput(image: GeneratedImage): Promise<AssetRecord> {
    const id = randomUUID();
    const relativePath = await this.writeFile(STORAGE_DIRS.OUTPUTS, id, image);
    try {
      return await this.insertRecord(
        id,
        relativePath,
        { role: 'output', source: 'generated', galleryId: null },
        image,
      );
    } catch (error) {
      this.logger.error(
        `Output file kept at ${relativePath}; its record was not saved: ${describeDbError(error)}`,
      );
      throw error;
    }
  }

  async getFile(id: string): Promise<AssetFile> {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new ApiError(404, 'not_found', 'Image not found.');
    }
    const mimeType = toSupportedMimeType(record.mimeType);
    try {
      return {
        bytes: await this.storage.read(record.relativePath),
        mimeType,
        fileName: assetFileName(record.role, record.id, mimeType),
      };
    } catch (error) {
      if (isMissingFile(error)) {
        this.logger.warn(`Stored file for asset ${record.id} is missing`);
        throw new ApiError(404, 'not_found', 'Image file not found.');
      }
      throw error;
    }
  }

  private async validateUpload(bytes: Buffer): Promise<StoredImage> {
    try {
      const image = await normalizeOrientation(
        bytes,
        await inspectInputImage(bytes),
      );
      return {
        bytes: image.bytes,
        mimeType: image.inspection.mimeType,
        width: image.inspection.width,
        height: image.inspection.height,
      };
    } catch (error) {
      if (error instanceof ImageValidationError) {
        throw toUploadError(error);
      }
      throw error;
    }
  }

  private async store(
    origin: AssetOrigin,
    image: StoredImage,
  ): Promise<AssetRecord> {
    const id = randomUUID();
    const relativePath = await this.writeFile(STORAGE_DIRS.INPUTS, id, image);
    return this.insertRecord(id, relativePath, origin, image);
  }

  private writeFile(
    folder: StorageFolder,
    id: string,
    image: StoredImage,
  ): Promise<string> {
    return this.storage.write(
      folder,
      id,
      extensionFor(image.mimeType),
      image.bytes,
    );
  }

  private insertRecord(
    id: string,
    relativePath: string,
    origin: AssetOrigin,
    image: StoredImage,
  ): Promise<AssetRecord> {
    return this.repository.insert({
      id,
      role: origin.role,
      source: origin.source,
      galleryId: origin.galleryId,
      mimeType: image.mimeType,
      width: image.width,
      height: image.height,
      byteSize: image.bytes.length,
      sha256: sha256(image.bytes),
      relativePath,
    });
  }
}
