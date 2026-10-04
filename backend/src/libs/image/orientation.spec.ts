import sharp from 'sharp';

import { makePng, makeRotatedJpeg } from '../../../test/helpers/test-images';
import { inspectImage } from './image-inspection';
import { needsOrientationFix, normalizeOrientation } from './orientation';

describe('normalizeOrientation', () => {
  it('keeps the original bytes when no rotation is needed', async () => {
    const png = await makePng({ width: 10, height: 20, alpha: true });
    const inspection = await inspectImage(png, 1_000_000);
    const result = await normalizeOrientation(png, inspection);
    expect(result.normalized).toBe(false);
    expect(result.bytes).toBe(png);
  });

  it('rotates EXIF-oriented images once and reports upright dimensions', async () => {
    const jpeg = await makeRotatedJpeg();
    const inspection = await inspectImage(jpeg, 1_000_000);
    expect(needsOrientationFix(inspection)).toBe(true);
    const result = await normalizeOrientation(jpeg, inspection);
    expect(result.normalized).toBe(true);
    expect(result.inspection).toMatchObject({
      format: 'jpeg',
      width: 20,
      height: 40,
    });
    expect((await sharp(result.bytes).metadata()).orientation ?? 1).toBe(1);
  });

  it('preserves alpha when rotating a PNG', async () => {
    const png = await sharp({
      create: {
        width: 30,
        height: 10,
        channels: 4,
        background: { r: 1, g: 2, b: 3, alpha: 0.5 },
      },
    })
      .png()
      .withMetadata({ orientation: 8 })
      .toBuffer();
    const result = await normalizeOrientation(
      png,
      await inspectImage(png, 1_000_000),
    );
    expect(result.inspection).toMatchObject({
      format: 'png',
      hasAlpha: true,
      width: 10,
      height: 30,
    });
  });
});
