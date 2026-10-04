/**
 * Minimal header parsing for the three accepted formats. Reading dimensions
 * from the header lets the client reject oversized images *before* asking the
 * browser to decode them, so a small file cannot allocate gigabytes of pixels.
 */

export type ImageFormat = "jpeg" | "png" | "webp"

export interface ImageDimensions {
  width: number
  height: number
}

export interface ImageHeader {
  format: ImageFormat
  animated: boolean
  /** Null when the header does not expose dimensions within the bytes read. */
  dimensions: ImageDimensions | null
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const WEBP_ANIMATION_FLAG = 0x02

function ascii(view: DataView, offset: number, length: number): string {
  let text = ""
  for (let i = 0; i < length; i += 1) {
    text += String.fromCharCode(view.getUint8(offset + i))
  }
  return text
}

function startsWith(view: DataView, bytes: readonly number[]): boolean {
  return (
    view.byteLength >= bytes.length &&
    bytes.every((byte, index) => view.getUint8(index) === byte)
  )
}

function detectFormat(view: DataView): ImageFormat | null {
  if (startsWith(view, PNG_SIGNATURE)) return "png"
  if (startsWith(view, [0xff, 0xd8, 0xff])) return "jpeg"
  if (
    view.byteLength >= 16 &&
    ascii(view, 0, 4) === "RIFF" &&
    ascii(view, 8, 4) === "WEBP"
  ) {
    return "webp"
  }
  return null
}

// APNG declares animation with an acTL chunk that must precede the first IDAT.
function readPng(view: DataView): Omit<ImageHeader, "format"> {
  const dimensions =
    view.byteLength >= 24 && ascii(view, 12, 4) === "IHDR"
      ? { width: view.getUint32(16), height: view.getUint32(20) }
      : null

  let offset = 8
  while (offset + 8 <= view.byteLength) {
    const type = ascii(view, offset + 4, 4)
    if (type === "acTL") return { animated: true, dimensions }
    if (type === "IDAT") break
    offset += 12 + view.getUint32(offset)
  }
  return { animated: false, dimensions }
}

function readWebp(view: DataView): Omit<ImageHeader, "format"> {
  if (view.byteLength < 30) return { animated: false, dimensions: null }
  const chunk = ascii(view, 12, 4)
  const uint24 = (offset: number) =>
    view.getUint8(offset) |
    (view.getUint8(offset + 1) << 8) |
    (view.getUint8(offset + 2) << 16)

  if (chunk === "VP8X") {
    return {
      animated: (view.getUint8(20) & WEBP_ANIMATION_FLAG) !== 0,
      dimensions: { width: uint24(24) + 1, height: uint24(27) + 1 },
    }
  }
  if (chunk === "VP8L") {
    const bits = view.getUint32(21, true)
    return {
      animated: false,
      dimensions: {
        width: (bits & 0x3fff) + 1,
        height: ((bits >>> 14) & 0x3fff) + 1,
      },
    }
  }
  if (chunk === "VP8 ") {
    return {
      animated: false,
      dimensions: {
        width: view.getUint16(26, true) & 0x3fff,
        height: view.getUint16(28, true) & 0x3fff,
      },
    }
  }
  return { animated: false, dimensions: null }
}

// SOF0–SOF15 carry the frame size; C4 (DHT), C8 (JPG) and CC (DAC) do not.
function isStartOfFrame(marker: number): boolean {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc
  )
}

function readJpeg(view: DataView): Omit<ImageHeader, "format"> {
  let offset = 2
  while (offset + 9 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break
    const marker = view.getUint8(offset + 1)
    if (marker === 0xff) {
      offset += 1
      continue
    }
    if (isStartOfFrame(marker)) {
      return {
        animated: false,
        dimensions: {
          height: view.getUint16(offset + 5),
          width: view.getUint16(offset + 7),
        },
      }
    }
    // Start of scan or end of image before a frame header: nothing to read.
    if (marker === 0xda || marker === 0xd9) break
    offset += 2 + view.getUint16(offset + 2)
  }
  return { animated: false, dimensions: null }
}

/**
 * Identifies the format from magic bytes (not the file name) and reads what
 * the header says about size and animation. Returns null for anything that is
 * not a JPEG, PNG or WebP.
 */
export function probeImageHeader(view: DataView): ImageHeader | null {
  const format = detectFormat(view)
  if (!format) return null
  try {
    const rest =
      format === "png"
        ? readPng(view)
        : format === "webp"
          ? readWebp(view)
          : readJpeg(view)
    return { format, ...rest }
  } catch (error) {
    // A truncated header throws a RangeError; decoding decides validity then.
    if (error instanceof RangeError) {
      return { format, animated: false, dimensions: null }
    }
    throw error
  }
}
