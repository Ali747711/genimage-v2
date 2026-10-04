import type { FileError, FileRejection } from "react-dropzone"

import {
  probeImageHeader,
  type ImageDimensions,
  type ImageFormat,
} from "@/lib/image-probe"

/**
 * Client-side limits from PRD §5.1. They only give fast, friendly feedback;
 * the server re-checks bytes and decoding and stays the source of truth.
 */
export const IMAGE_LIMITS = {
  maxFileBytes: 10 * 1024 * 1024,
  maxCombinedBytes: 20 * 1024 * 1024,
  maxPixels: 30_000_000,
} as const

export const ACCEPTED_IMAGE_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
} as const

// Enough for any PNG/WebP header and nearly every JPEG frame header (EXIF and
// ICC segments come first). If a JPEG frame header lies beyond this, decoding
// still validates the file.
const HEADER_BYTES = 1024 * 1024

export interface ImageFacts extends ImageDimensions {
  format: ImageFormat
}

export type InspectionCode =
  "image-unreadable" | "image-animated" | "image-too-many-pixels"

export type RejectionCode =
  | "file-invalid-type"
  | "file-too-large"
  | "too-many-files"
  | "combined-too-large"
  | InspectionCode
  /** The server refused the file for a reason the client cannot name. */
  | "upload-rejected"
  /** The upload got no answer from the local server. */
  | "upload-unreachable"
  | "unknown"

export interface ImageRejection {
  code: RejectionCode
  /** Null when several files were dropped at once. */
  fileName: string | null
  fileSize: number | null
  fileCount: number
}

type Inspection =
  { ok: true; facts: ImageFacts } | { ok: false; code: InspectionCode }

// Keyed by File so the dropzone validator and the drop handler share one
// decode; entries are released with the File.
const inspections = new WeakMap<File, Inspection>()

function exceedsPixelLimit({ width, height }: ImageDimensions): boolean {
  return width * height > IMAGE_LIMITS.maxPixels
}

async function decodeDimensions(file: File): Promise<ImageDimensions | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const dimensions = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return dimensions
  } catch {
    // A decode failure is the answer we are looking for, not an app error.
    return null
  }
}

async function readHeader(file: File): Promise<DataView | null> {
  try {
    return new DataView(await file.slice(0, HEADER_BYTES).arrayBuffer())
  } catch {
    // The file became unreadable (moved, permissions); treat it as unusable.
    return null
  }
}

async function runInspection(file: File): Promise<Inspection> {
  const view = await readHeader(file)
  const header = view ? probeImageHeader(view) : null
  if (!header) return { ok: false, code: "image-unreadable" }
  if (header.animated) return { ok: false, code: "image-animated" }
  if (header.dimensions && exceedsPixelLimit(header.dimensions)) {
    return { ok: false, code: "image-too-many-pixels" }
  }

  const decoded = await decodeDimensions(file)
  if (!decoded) return { ok: false, code: "image-unreadable" }
  if (exceedsPixelLimit(decoded)) {
    return { ok: false, code: "image-too-many-pixels" }
  }
  return { ok: true, facts: { format: header.format, ...decoded } }
}

/** Verifies magic bytes, animation, pixel count and that the browser can decode it. */
export async function inspectImageFile(file: File): Promise<Inspection> {
  const cached = inspections.get(file)
  if (cached) return cached
  const result = await runInspection(file)
  inspections.set(file, result)
  return result
}

/** Facts from a finished inspection, without decoding again. */
export function peekImageFacts(file: File): ImageFacts | null {
  const inspection = inspections.get(file)
  return inspection?.ok ? inspection.facts : null
}

/**
 * react-dropzone validator. Type and per-file size errors are reported by the
 * dropzone itself; this adds the combined limit and content checks.
 */
export async function validateImageFile(
  file: File,
  reservedBytes: number
): Promise<FileError | null> {
  if (file.size > IMAGE_LIMITS.maxFileBytes) return null
  if (file.size + reservedBytes > IMAGE_LIMITS.maxCombinedBytes) {
    return { code: "combined-too-large", message: "combined-too-large" }
  }
  const inspection = await inspectImageFile(file)
  return inspection.ok
    ? null
    : { code: inspection.code, message: inspection.code }
}

const KNOWN_CODES: ReadonlySet<string> = new Set<RejectionCode>([
  "file-invalid-type",
  "file-too-large",
  "too-many-files",
  "combined-too-large",
  "image-unreadable",
  "image-animated",
  "image-too-many-pixels",
])

function isRejectionCode(code: string): code is RejectionCode {
  return KNOWN_CODES.has(code)
}

function toRejectionCode(code: string | undefined): RejectionCode {
  return code && isRejectionCode(code) ? code : "unknown"
}

/**
 * Collapses a drop result into the single error to show, or null when exactly
 * one file was accepted. Several files are refused outright rather than
 * silently keeping the first, so the user always chooses which image is used.
 */
export function toImageRejection(
  accepted: readonly File[],
  rejections: readonly FileRejection[]
): ImageRejection | null {
  const fileCount = accepted.length + rejections.length
  if (fileCount > 1) {
    return { code: "too-many-files", fileName: null, fileSize: null, fileCount }
  }
  const [rejection] = rejections
  if (!rejection) return null
  return {
    // Errors are ordered type → size → custom, so the first is the most basic.
    code: toRejectionCode(rejection.errors[0]?.code),
    fileName: rejection.file.name,
    fileSize: rejection.file.size,
    fileCount,
  }
}

export interface ByteUnits {
  b: string
  kb: string
  mb: string
}

const DEFAULT_UNITS: ByteUnits = { b: "B", kb: "KB", mb: "MB" }

/**
 * Binary units with the labels people expect ("10 MB" = 10 × 1024²), in the
 * UI language's unit names and decimal separator.
 */
export function formatBytes(
  bytes: number,
  units: ByteUnits = DEFAULT_UNITS,
  numberLocale = "en"
): string {
  const format = new Intl.NumberFormat(numberLocale, {
    maximumFractionDigits: 1,
  })
  if (bytes < 1024) return `${format.format(bytes)} ${units.b}`
  if (bytes < 1024 * 1024) {
    return `${format.format(Math.round(bytes / 1024))} ${units.kb}`
  }
  return `${format.format(bytes / (1024 * 1024))} ${units.mb}`
}
