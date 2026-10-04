import { GENERATION } from '../config';
import type { SupportedImageMimeType } from '../types/image.types';

/** Server-generated file names for headers; no user text ever reaches a filename. */

const EXTENSION_BY_MIME: Readonly<Record<SupportedImageMimeType, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function extensionFor(mimeType: SupportedImageMimeType): string {
  return EXTENSION_BY_MIME[mimeType];
}

function shortId(id: string): string {
  return id.replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
}

function compactUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/\.\d{3}Z$/, '')
    .replace(/[-:]/g, '')
    .replace('T', '-');
}

/** e.g. `genimage-20261004-101530-1a2b3c4d.png` */
export function downloadFileName(
  generationId: string,
  completedAt: Date,
  mimeType: SupportedImageMimeType,
): string {
  return `${GENERATION.DOWNLOAD_FILE_PREFIX}-${compactUtc(completedAt)}-${shortId(generationId)}.${extensionFor(mimeType)}`;
}

/** e.g. `product-1a2b3c4d.jpg` for inline previews. */
export function assetFileName(
  role: string,
  assetId: string,
  mimeType: SupportedImageMimeType,
): string {
  return `${role}-${shortId(assetId)}.${extensionFor(mimeType)}`;
}

/** Header value; names are already ASCII-safe so a plain quoted filename is enough. */
export function contentDisposition(
  type: 'inline' | 'attachment',
  fileName: string,
): string {
  return `${type}; filename="${fileName}"`;
}
