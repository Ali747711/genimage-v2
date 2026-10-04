import { describe, expect, it } from "vitest"

import { generation } from "@/test/fixtures"

import { unresolvedPending } from "./recovery"
import type { Submission } from "./types"

const latest = generation()
const STORED: Submission = {
  key: "c0ffee00-1234-4abc-9def-0123456789ab",
  body: latest.request,
}

describe("unresolvedPending", () => {
  it.each(["preparing_prompt", "generating_image", "saving_result"] as const)(
    "drops it when the matching request is active (%s)",
    (status) => {
      expect(unresolvedPending(STORED, generation({ status }))).toBeNull()
    }
  )

  it.each(["completed", "failed", "interrupted"] as const)(
    "drops it when the matching request is terminal (%s)",
    (status) => {
      expect(unresolvedPending(STORED, generation({ status }))).toBeNull()
    }
  )

  it("keeps it when the latest request is a different one", () => {
    const other = generation({
      status: "completed",
      request: { ...latest.request, productAssetId: "another-asset" },
    })

    expect(unresolvedPending(STORED, other)).toBe(STORED)
  })

  it("keeps it when the server has no requests", () => {
    expect(unresolvedPending(STORED, null)).toBe(STORED)
  })

  it("returns null when nothing was pending", () => {
    expect(unresolvedPending(null, latest)).toBeNull()
  })
})
