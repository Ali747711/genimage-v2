import sharp from 'sharp';

import { INPUT_IMAGE_LIMITS } from '../config';
import type {
  ImageInspection,
  SupportedImageFormat,
} from '../types/image.types';
import { inspectImage } from './image-inspection';

/**
 * PRD §5.1: normalize orientation only when needed. Images without an EXIF rotation keep
 * their original bytes; rotated ones are re-encoded once in the same format, alpha and
 * ICC profile preserved, so every consumer sees the upright pixels.
 */

export interface NormalizedImage {
  readonly bytes: Buffer;
  readonly inspection: ImageInspection;
  readonly normalized: boolean;
}

/** High quality keeps the single re-encode visually lossless for lossy formats. */
const REENCODE_QUALITY = 95;

export function needsOrientationFix(inspection: ImageInspection): boolean {
  return inspection.orientation !== null && inspection.orientation !== 1;
}

function encode(image: sharp.Sharp, format: SupportedImageFormat): sharp.Sharp {
  if (format === 'jpeg') {
    return image.jpeg({ quality: REENCODE_QUALITY });
  }
  if (format === 'webp') {
    return image.webp({ quality: REENCODE_QUALITY });
  }
  return image.png();
}

export async function normalizeOrientation(
  bytes: Buffer,
  inspection: ImageInspection,
): Promise<NormalizedImage> {
  if (!needsOrientationFix(inspection)) {
    return { bytes, inspection, normalized: false };
  }
  const upright = sharp(bytes, {
    limitInputPixels: INPUT_IMAGE_LIMITS.MAX_PIXELS,
  })
    .autoOrient()
    .keepIccProfile();
  const encoded = await encode(upright, inspection.format).toBuffer();
  return {
    bytes: encoded,
    inspection: await inspectImage(encoded, INPUT_IMAGE_LIMITS.MAX_PIXELS),
    normalized: true,
  };
}
