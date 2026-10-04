import { makeApng, makeJpeg, makePng } from '../../../test/helpers/test-images';
import { inspectImage } from './image-inspection';
import { isAnimatedPng } from './png-chunks';

describe('isAnimatedPng', () => {
  it('detects an acTL chunk before IDAT', async () => {
    expect(isAnimatedPng(await makeApng())).toBe(true);
    expect(isAnimatedPng(await makePng({ width: 4, height: 4 }))).toBe(false);
    expect(isAnimatedPng(await makeJpeg({ width: 4, height: 4 }))).toBe(false);
    expect(isAnimatedPng(Buffer.from([0x89, 0x50]))).toBe(false);
  });

  it('makes inspectImage reject APNG even though libvips sees one frame', async () => {
    await expect(inspectImage(await makeApng(), 1000)).rejects.toMatchObject({
      reason: 'animated',
    });
  });
});
