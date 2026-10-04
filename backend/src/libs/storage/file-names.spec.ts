import {
  assetFileName,
  contentDisposition,
  downloadFileName,
  extensionFor,
} from './file-names';

describe('file-names', () => {
  it('builds safe generated names', () => {
    const id = '1A2b3c4d-5e6f-4000-8000-000000000000';
    expect(
      downloadFileName(id, new Date('2026-10-04T10:15:30.123Z'), 'image/png'),
    ).toBe('genimage-20261004-101530-1A2b3c4d.png');
    expect(assetFileName('product', id, 'image/jpeg')).toBe(
      'product-1A2b3c4d.jpg',
    );
    expect(extensionFor('image/webp')).toBe('webp');
    expect(contentDisposition('attachment', 'a.png')).toBe(
      'attachment; filename="a.png"',
    );
  });
});
