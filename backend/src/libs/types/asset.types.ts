import type { AssetRole } from '../enums/asset.enum';
import type { SupportedImageMimeType } from './image.types';

/** Public description of a stored image; returned by POST /api/assets. */
export interface AssetView {
  readonly id: string;
  readonly role: AssetRole;
  readonly url: string;
  readonly mimeType: SupportedImageMimeType;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
}

/** Bytes and headers for serving one stored image. */
export interface AssetFile {
  readonly bytes: Buffer;
  readonly mimeType: SupportedImageMimeType;
  readonly fileName: string;
}

/** One curated inspiration image, read and validated at boot. */
export interface GalleryEntry {
  readonly id: string;
  readonly bytes: Buffer;
  readonly mimeType: SupportedImageMimeType;
  readonly width: number;
  readonly height: number;
  readonly byteSize: number;
  readonly sha256: string;
}
