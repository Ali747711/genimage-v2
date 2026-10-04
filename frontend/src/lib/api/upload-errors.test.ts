import { describe, expect, it } from "vitest"

import type { ApiFailure } from "./http"
import { toUploadRejection } from "./upload-errors"

const file = { name: "poster.png", size: 2048 }

function http(code: string, status = 400): ApiFailure {
  return { kind: "http", status, code, fields: [] }
}

describe("toUploadRejection", () => {
  it.each([
    ["unsupported_format", "file-invalid-type"],
    ["animated", "image-animated"],
    ["corrupt", "image-unreadable"],
    ["empty", "image-unreadable"],
    ["too_many_pixels", "image-too-many-pixels"],
    ["file_too_large", "file-too-large"],
    ["invalid_upload", "upload-rejected"],
    ["forbidden_origin", "upload-rejected"],
    ["constructor", "upload-rejected"],
  ])("maps server code %s to %s", (code, expected) => {
    expect(toUploadRejection(http(code), file)).toEqual({
      code: expected,
      fileName: "poster.png",
      fileSize: 2048,
      fileCount: 1,
    })
  })

  it("explains an unreachable server separately", () => {
    expect(toUploadRejection({ kind: "unreachable" }, file)?.code).toBe(
      "upload-unreachable"
    )
  })

  it("treats an unexpected body as a rejection", () => {
    expect(
      toUploadRejection({ kind: "invalid_response", status: 201 }, file)?.code
    ).toBe("upload-rejected")
  })

  it("shows nothing for a cancelled upload", () => {
    expect(toUploadRejection({ kind: "aborted" }, file)).toBeNull()
  })
})
