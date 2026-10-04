import type { AssetRole } from '../enums/asset.enum';
import type { AssetView } from '../types/asset.types';
import type { SupportedImageMimeType } from '../types/image.types';

/** Maps stored asset rows to their public shape. */

const SUPPORTED_MIME_TYPES: readonly SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export function toSupportedMimeType(value: string): SupportedImageMimeType {
  const match = SUPPORTED_MIME_TYPES.find((mime) => mime === value);
  if (!match) {
    throw new Error('Stored asset has an unsupported MIME type.');
  }
  return match;
}

export function assetUrl(id: string): string {
  return `/api/assets/${id}`;
}

interface AssetFields {
  readonly id: string;
  readonly role: AssetRole;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly byteSize: number;
}

export function toAssetView(asset: AssetFields): AssetView {
  return {
    id: asset.id,
    role: asset.role,
    url: assetUrl(asset.id),
    mimeType: toSupportedMimeType(asset.mimeType),
    width: asset.width,
    height: asset.height,
    bytes: asset.byteSize,
  };
}
