import { describe, expect, it } from "vitest"

import { generation } from "@/test/fixtures"

import { toResultView } from "./view"

const success = generation({ id: "old", status: "completed" })

describe("toResultView", () => {
  it("is empty with no history", () => {
    expect(toResultView(null, null)).toEqual({ kind: "empty" })
  })

  it("shows the last success when nothing newer exists", () => {
    expect(toResultView(null, success)).toEqual({
      kind: "completed",
      generation: success,
    })
  })

  it.each(["generating_image", "failed", "interrupted"] as const)(
    "keeps the previous success under a %s request",
    (status) => {
      const latest = generation({ id: "new", status })
      const view = toResultView(latest, success)

      expect(view).toMatchObject({ generation: latest, previous: success })
      expect(view.kind).toBe(status === "generating_image" ? "active" : status)
    }
  )

  it("does not repeat the latest request as its own previous result", () => {
    expect(toResultView(success, success)).toEqual({
      kind: "completed",
      generation: success,
    })
  })
})
