import sharp from 'sharp';

import type { InputImage } from '../../src/libs/types/image.types';

interface SolidImageOptions {
  readonly width: number;
  readonly height: number;
  readonly alpha?: boolean;
}

function solid({ width, height, alpha = false }: SolidImageOptions) {
  return sharp({
    create: {
      width,
      height,
      channels: alpha ? 4 : 3,
      background: alpha
        ? { r: 240, g: 120, b: 180, alpha: 0.5 }
        : { r: 240, g: 120, b: 180 },
    },
  });
}

export function makePng(options: SolidImageOptions): Promise<Buffer> {
  return solid(options).png().toBuffer();
}

export function makeJpeg(options: SolidImageOptions): Promise<Buffer> {
  return solid(options).jpeg().toBuffer();
}

export async function makeAnimatedWebp(): Promise<Buffer> {
  const frames = await Promise.all([
    makePng({ width: 16, height: 16 }),
    solid({ width: 16, height: 16 }).negate().png().toBuffer(),
  ]);
  return sharp(frames, { join: { animated: true } })
    .webp()
    .toBuffer();
}

export async function makeInputImages(): Promise<{
  product: InputImage;
  inspiration: InputImage;
}> {
  const [productBytes, inspirationBytes] = await Promise.all([
    makePng({ width: 32, height: 40, alpha: true }),
    makeJpeg({ width: 40, height: 50 }),
  ]);
  return {
    product: {
      bytes: productBytes,
      filename: 'product.png',
      mimeType: 'image/png',
    },
    inspiration: {
      bytes: inspirationBytes,
      filename: 'inspiration.jpg',
      mimeType: 'image/jpeg',
    },
  };
}
