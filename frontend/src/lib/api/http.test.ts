import { describe, expect, it } from "vitest"
import { z } from "zod/mini"

import { errorResponse, jsonResponse, queuedFetch } from "@/test/fixtures"

import { mapResult, requestJson } from "./http"

const schema = z.object({ id: z.string() })

describe("requestJson", () => {
  it("returns validated data and the status", async () => {
    const { fetch, calls } = queuedFetch(jsonResponse(202, { id: "a", extra: 1 }))

    const result = await requestJson(fetch, "/api/x", { method: "POST" }, schema)

    expect(result).toEqual({ ok: true, status: 202, data: { id: "a" } })
    expect(calls[0]?.init?.headers).toMatchObject({ Accept: "application/json" })
  })

  it("rejects a 2xx body that does not match the schema", async () => {
    const { fetch } = queuedFetch(jsonResponse(200, { id: 42 }))

    const result = await requestJson(fetch, "/api/x", {}, schema)

    expect(result).toEqual({
      ok: false,
      error: { kind: "invalid_response", status: 200 },
    })
  })

  it("rejects a 2xx body that is not JSON", async () => {
    const { fetch } = queuedFetch(new Response("<html>", { status: 200 }))

    const result = await requestJson(fetch, "/api/x", {}, schema)

    expect(result).toEqual({
      ok: false,
      error: { kind: "invalid_response", status: 200 },
    })
  })

  it("maps the error envelope to code and field paths, never the message", async () => {
    const { fetch } = queuedFetch(
      errorResponse(400, "invalid_request", [
        { field: "seller.productName", message: "Product name is required" },
      ])
    )

    const result = await requestJson(fetch, "/api/x", {}, schema)

    expect(result).toEqual({
      ok: false,
      error: {
        kind: "http",
        status: 400,
        code: "invalid_request",
        fields: ["seller.productName"],
      },
    })
    expect(JSON.stringify(result)).not.toContain("server text")
  })

  it("treats a non-envelope error (the dev proxy while the API is down) as unreachable", async () => {
    const { fetch } = queuedFetch(new Response("", { status: 500 }))

    const result = await requestJson(fetch, "/api/x", {}, schema)

    expect(result).toEqual({ ok: false, error: { kind: "unreachable" } })
  })

  it("treats a network error as unreachable", async () => {
    const { fetch } = queuedFetch(new TypeError("Failed to fetch"))

    const result = await requestJson(fetch, "/api/x", {}, schema)

    expect(result).toEqual({ ok: false, error: { kind: "unreachable" } })
  })

  it("reports an aborted request as aborted", async () => {
    const controller = new AbortController()
    controller.abort()
    const { fetch } = queuedFetch(new DOMException("aborted", "AbortError"))

    const result = await requestJson(
      fetch,
      "/api/x",
      { signal: controller.signal },
      schema
    )

    expect(result).toEqual({ ok: false, error: { kind: "aborted" } })
  })

  it("reports an abort that lands while the body is read", async () => {
    const controller = new AbortController()
    const { fetch } = queuedFetch(async () => {
      controller.abort()
      return jsonResponse(200, { id: "late" })
    })

    const result = await requestJson(
      fetch,
      "/api/x",
      { signal: controller.signal },
      schema
    )

    expect(result).toEqual({ ok: false, error: { kind: "aborted" } })
  })
})

describe("mapResult", () => {
  it("transforms data and passes failures through", () => {
    expect(
      mapResult({ ok: true, status: 200, data: 2 }, (value) => value * 3)
    ).toEqual({ ok: true, status: 200, data: 6 })
    const failed = { ok: false as const, error: { kind: "unreachable" as const } }
    expect(mapResult(failed, () => 1)).toBe(failed)
  })
})
