/**
 * Minimal PNG chunk walk. libvips decodes only the first frame of an APNG and reports one
 * page, so an `acTL` chunk before the first `IDAT` is the reliable animation signal.
 */

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const CHUNK_OVERHEAD = 12;

export function isAnimatedPng(bytes: Buffer): boolean {
  if (
    bytes.length < PNG_SIGNATURE.length ||
    !bytes.subarray(0, 8).equals(PNG_SIGNATURE)
  ) {
    return false;
  }
  let offset = PNG_SIGNATURE.length;
  while (offset + CHUNK_OVERHEAD <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('latin1', offset + 4, offset + 8);
    if (type === 'acTL') {
      return true;
    }
    if (type === 'IDAT' || type === 'IEND') {
      return false;
    }
    offset += CHUNK_OVERHEAD + length;
  }
  return false;
}
