import sharp from 'sharp';

import { INPUT_IMAGE_LIMITS } from '../config';
import type {
  ImageInspection,
  SupportedImageFormat,
  SupportedImageMimeType,
} from '../types/image.types';
import { ImageValidationError } from './errors/image-validation.error';
import { isAnimatedPng } from './png-chunks';

/**
 * Byte-level image checks with sharp: format, dimensions, alpha, animation and a full
 * decode to catch truncated files. Read-only — bytes are never re-encoded here.
 */

const MIME_BY_FORMAT: Readonly<
  Record<SupportedImageFormat, SupportedImageMimeType>
> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function toSupportedFormat(format: string | undefined): SupportedImageFormat {
  if (format === 'jpeg' || format === 'png' || format === 'webp') {
    return format;
  }
  throw new ImageValidationError(
    'unsupported_format',
    'Only JPEG, PNG and static WebP images are supported.',
  );
}

async function readMetadata(bytes: Buffer): Promise<sharp.Metadata> {
  try {
    // Pixel limits are checked explicitly below so the error reason stays precise.
    return await sharp(bytes, { limitInputPixels: false }).metadata();
  } catch {
    throw new ImageValidationError(
      'unsupported_format',
      'The file is not a readable JPEG, PNG or WebP image.',
    );
  }
}

async function decodeFully(
  bytes: Buffer,
  maxPixels: number,
): Promise<sharp.Stats> {
  try {
    return await sharp(bytes, {
      failOn: 'error',
      limitInputPixels: maxPixels,
    }).stats();
  } catch {
    throw new ImageValidationError(
      'corrupt',
      'The image could not be fully decoded.',
    );
  }
}

/** Validates and describes any image (input or generated) under a decoded-pixel limit. */
export async function inspectImage(
  bytes: Buffer,
  maxPixels: number,
): Promise<ImageInspection> {
  if (bytes.length === 0) {
    throw new ImageValidationError('empty', 'The image is empty.');
  }
  const metadata = await readMetadata(bytes);
  const format = toSupportedFormat(metadata.format);
  if ((metadata.pages ?? 1) > 1 || (format === 'png' && isAnimatedPng(bytes))) {
    throw new ImageValidationError(
      'animated',
      'Animated images are not supported.',
    );
  }
  if (metadata.width * metadata.height > maxPixels) {
    throw new ImageValidationError(
      'too_many_pixels',
      'The image has too many pixels.',
    );
  }
  const stats = await decodeFully(bytes, maxPixels);
  return {
    format,
    mimeType: MIME_BY_FORMAT[format],
    width: metadata.width,
    height: metadata.height,
    hasAlpha: metadata.hasAlpha,
    isOpaque: stats.isOpaque,
    orientation: metadata.orientation ?? null,
    byteLength: bytes.length,
  };
}

/** PRD §5.1 limits for one uploaded input: 10 MB, 30 megapixels, JPEG/PNG/static WebP. */
export async function inspectInputImage(
  bytes: Buffer,
): Promise<ImageInspection> {
  if (bytes.length > INPUT_IMAGE_LIMITS.MAX_FILE_BYTES) {
    throw new ImageValidationError(
      'too_large',
      'Each image must be 10 MB or smaller.',
    );
  }
  return inspectImage(bytes, INPUT_IMAGE_LIMITS.MAX_PIXELS);
}

export function assertCombinedInputSize(images: readonly Buffer[]): void {
  const total = images.reduce((sum, image) => sum + image.length, 0);
  if (total > INPUT_IMAGE_LIMITS.MAX_COMBINED_BYTES) {
    throw new ImageValidationError(
      'combined_too_large',
      'Images must be 20 MB or smaller combined.',
    );
  }
}
