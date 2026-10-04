import { crc32 } from 'node:zlib';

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

export function makeWebp(options: SolidImageOptions): Promise<Buffer> {
  return solid(options).webp().toBuffer();
}

export function makeGif(): Promise<Buffer> {
  return solid({ width: 16, height: 16 }).gif().toBuffer();
}

/** Valid PNG header, truncated pixel data. */
export async function makeCorruptPng(): Promise<Buffer> {
  const png = await sharp({
    create: {
      width: 64,
      height: 64,
      channels: 3,
      background: { r: 0, g: 0, b: 0 },
      noise: { type: 'gaussian', mean: 128, sigma: 40 },
    },
  })
    .png()
    .toBuffer();
  return png.subarray(0, Math.floor(png.length / 2));
}

/** 6000×5001 = 30,006,000 px: just over the 30 MP limit, tiny on disk. */
export function makeTooManyPixelsPng(): Promise<Buffer> {
  return makePng({ width: 6000, height: 5001 });
}

/** A JPEG stored sideways: 40×20 pixels with EXIF orientation 6 (display 20×40). */
export function makeRotatedJpeg(): Promise<Buffer> {
  return solid({ width: 40, height: 20 })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

/** A PNG with an `acTL` chunk after IHDR: an APNG that libvips decodes as one frame. */
export async function makeApng(): Promise<Buffer> {
  const png = await makePng({ width: 16, height: 16 });
  const ihdrEnd = 8 + 4 + 4 + 13 + 4;
  const actl = Buffer.alloc(8);
  actl.writeUInt32BE(2, 0);
  actl.writeUInt32BE(0, 4);
  return Buffer.concat([
    png.subarray(0, ihdrEnd),
    pngChunk('acTL', actl),
    png.subarray(ihdrEnd),
  ]);
}

/** What a successful image call returns: an opaque 1024×1280 PNG. */
export function makeOutputPng(): Promise<Buffer> {
  return makePng({ width: 1024, height: 1280 });
}
