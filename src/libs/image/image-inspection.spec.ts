import sharp from 'sharp';

import {
  makeAnimatedWebp,
  makeJpeg,
  makePng,
} from '../../../test/helpers/test-images';
import { INPUT_IMAGE_LIMITS } from '../config';
import { ImageValidationError } from './errors/image-validation.error';
import {
  assertCombinedInputSize,
  inspectImage,
  inspectInputImage,
} from './image-inspection';

async function reasonOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ImageValidationError) {
      return error.reason;
    }
    throw error;
  }
  return 'no error';
}

describe('inspectInputImage', () => {
  it('reads PNG facts from the bytes, including partial alpha', async () => {
    const bytes = await makePng({ width: 32, height: 40, alpha: true });
    await expect(inspectInputImage(bytes)).resolves.toEqual({
      format: 'png',
      mimeType: 'image/png',
      width: 32,
      height: 40,
      hasAlpha: true,
      isOpaque: false,
      orientation: null,
      byteLength: bytes.length,
    });
  });

  it('reads JPEG facts', async () => {
    const bytes = await makeJpeg({ width: 40, height: 50 });
    await expect(inspectInputImage(bytes)).resolves.toMatchObject({
      format: 'jpeg',
      mimeType: 'image/jpeg',
      hasAlpha: false,
      isOpaque: true,
    });
  });

  it('reports EXIF orientation without changing it', async () => {
    const bytes = await sharp(await makeJpeg({ width: 40, height: 50 }))
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    await expect(inspectInputImage(bytes)).resolves.toMatchObject({
      orientation: 6,
      width: 40,
      height: 50,
    });
  });

  it('rejects empty input', async () => {
    expect(await reasonOf(inspectInputImage(Buffer.alloc(0)))).toBe('empty');
  });

  it('rejects files over the byte limit before decoding', async () => {
    const big = Buffer.alloc(INPUT_IMAGE_LIMITS.MAX_FILE_BYTES + 1);
    expect(await reasonOf(inspectInputImage(big))).toBe('too_large');
  });

  it('rejects unknown bytes', async () => {
    expect(await reasonOf(inspectInputImage(Buffer.from('not an image')))).toBe(
      'unsupported_format',
    );
  });

  it('rejects GIF as unsupported', async () => {
    const gif = await sharp(await makePng({ width: 8, height: 8 }))
      .gif()
      .toBuffer();
    expect(await reasonOf(inspectInputImage(gif))).toBe('unsupported_format');
  });

  it('rejects truncated files as corrupt', async () => {
    const bytes = await makePng({ width: 64, height: 64 });
    const truncated = bytes.subarray(0, bytes.length - 24);
    expect(await reasonOf(inspectInputImage(truncated))).toBe('corrupt');
  });

  it('rejects animated images', async () => {
    expect(await reasonOf(inspectInputImage(await makeAnimatedWebp()))).toBe(
      'animated',
    );
  });
});

describe('inspectImage', () => {
  it('enforces the decoded pixel limit', async () => {
    const bytes = await makePng({ width: 100, height: 100 });
    expect(await reasonOf(inspectImage(bytes, 9_999))).toBe('too_many_pixels');
    await expect(inspectImage(bytes, 10_000)).resolves.toMatchObject({
      width: 100,
    });
  });
});

describe('assertCombinedInputSize', () => {
  it('allows inputs within the combined limit', () => {
    expect(() =>
      assertCombinedInputSize([Buffer.alloc(10), Buffer.alloc(10)]),
    ).not.toThrow();
  });

  it('rejects inputs over the combined limit', () => {
    const half = INPUT_IMAGE_LIMITS.MAX_COMBINED_BYTES / 2;
    expect(() =>
      assertCombinedInputSize([Buffer.alloc(half), Buffer.alloc(half + 1)]),
    ).toThrow(ImageValidationError);
  });
});
