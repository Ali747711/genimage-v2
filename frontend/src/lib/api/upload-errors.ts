import type { ImageRejection, RejectionCode } from "@/lib/image-file"

import type { ApiFailure } from "./http"

/**
 * Server upload rejections reuse the client's rejection codes where the
 * reason is the same, so the seller sees one consistent localized message
 * whichever side caught the problem (PRD §5.1).
 */
const SERVER_CODES: ReadonlyMap<string, RejectionCode> = new Map<
  string,
  RejectionCode
>([
  ["unsupported_format", "file-invalid-type"],
  ["animated", "image-animated"],
  ["corrupt", "image-unreadable"],
  ["empty", "image-unreadable"],
  ["too_many_pixels", "image-too-many-pixels"],
  ["file_too_large", "file-too-large"],
  ["payload_too_large", "file-too-large"],
])

function rejectionCode(error: ApiFailure): RejectionCode {
  switch (error.kind) {
    case "unreachable":
      return "upload-unreachable"
    case "http":
      return SERVER_CODES.get(error.code) ?? "upload-rejected"
    case "invalid_response":
    case "aborted":
      return "upload-rejected"
  }
}

/** The rejection to show for a failed upload, or null when it was cancelled. */
export function toUploadRejection(
  error: ApiFailure,
  file: Pick<File, "name" | "size">
): ImageRejection | null {
  if (error.kind === "aborted") return null
  return {
    code: rejectionCode(error),
    fileName: file.name,
    fileSize: file.size,
    fileCount: 1,
  }
}
