import { readFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';

import { z } from 'zod';

import { SellerInputSchema } from '../../src/libs/dto/openai/seller-input.dto';
import {
  assertCombinedInputSize,
  inspectInputImage,
} from '../../src/libs/image/image-inspection';
import { messageOf } from './spike-args';
import type { LoadedImage, LoadedSample } from './spike.types';

/** Loads a sample JSON (image paths relative to the file) and validates everything offline. */

export class SpikeInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpikeInputError';
  }
}

const SampleFileSchema = z.object({
  productImagePath: z.string().min(1),
  inspirationImagePath: z.string().min(1),
  seller: z.unknown(),
});

function issuesToText(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; ');
}

async function readJson(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as unknown;
  } catch {
    throw new SpikeInputError(`Cannot read sample JSON at ${path}.`);
  }
}

async function readBytes(path: string, role: string): Promise<Buffer> {
  try {
    return await readFile(path);
  } catch {
    throw new SpikeInputError(`Cannot read the ${role} image at ${path}.`);
  }
}

async function loadImage(path: string, role: string): Promise<LoadedImage> {
  const bytes = await readBytes(path, role);
  try {
    const inspection = await inspectInputImage(bytes);
    return {
      path,
      inspection,
      input: { bytes, filename: basename(path), mimeType: inspection.mimeType },
    };
  } catch (error) {
    const reason = messageOf(error, 'invalid image');
    throw new SpikeInputError(`The ${role} image is invalid: ${reason}`);
  }
}

export async function loadSample(samplePath: string): Promise<LoadedSample> {
  const absolute = resolve(samplePath);
  const file = SampleFileSchema.safeParse(await readJson(absolute));
  if (!file.success) {
    throw new SpikeInputError(`Sample file: ${issuesToText(file.error)}`);
  }
  const seller = SellerInputSchema.safeParse(file.data.seller);
  if (!seller.success) {
    throw new SpikeInputError(`Seller input: ${issuesToText(seller.error)}`);
  }
  const base = dirname(absolute);
  const product = await loadImage(
    resolve(base, file.data.productImagePath),
    'product',
  );
  const inspiration = await loadImage(
    resolve(base, file.data.inspirationImagePath),
    'inspiration',
  );
  try {
    assertCombinedInputSize([product.input.bytes, inspiration.input.bytes]);
  } catch (error) {
    throw new SpikeInputError(messageOf(error, 'Images are too large.'));
  }
  return { samplePath: absolute, seller: seller.data, product, inspiration };
}
