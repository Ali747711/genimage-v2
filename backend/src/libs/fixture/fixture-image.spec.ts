import sharp from 'sharp';

import { makeJpeg, makePng } from '../../../test/helpers/test-images';
import { renderFixtureImage } from './fixture-image';

describe('renderFixtureImage', () => {
  it('renders an opaque PNG at the requested size, with or without readable references', async () => {
    const references = [
      await makePng({ width: 30, height: 40, alpha: true }),
      Buffer.from('broken'),
    ];
    const png = await renderFixtureImage(
      { width: 1024, height: 1280, value: '1024x1280' },
      references,
    );
    const metadata = await sharp(png).metadata();
    expect([
      metadata.format,
      metadata.width,
      metadata.height,
      metadata.hasAlpha,
    ]).toEqual(['png', 1024, 1280, false]);
    const plain = await renderFixtureImage(
      { width: 512, height: 640, value: '512x640' },
      [await makeJpeg({ width: 8, height: 8 })],
    );
    expect((await sharp(plain).metadata()).width).toBe(512);
  });
});
