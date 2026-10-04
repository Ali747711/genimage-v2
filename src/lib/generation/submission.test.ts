import { describe, expect, it } from "vitest"

import { createApiClient } from "@/lib/api/client"
import type { ApiResult } from "@/lib/api/http"
import {
  errorResponse,
  GENERATION_ID,
  jsonResponse,
  PRODUCT_ID,
  queuedFetch,
} from "@/test/fixtures"

import {
  createSubmission,
  sendSubmission,
  toSendOutcome,
  type PendingStore,
} from "./submission"
import type { GenerationRequestBody, Submission, SubmitAccepted } from "./types"

const BODY: GenerationRequestBody = {
  productAssetId: PRODUCT_ID,
  inspiration: { galleryId: "oval-mirror" },
  seller: {
    productName: "Rose Eau",
    creativeInstructions: "Pink floral editorial",
    posterLanguage: "uz",
  },
}

const ACCEPTED = { id: GENERATION_ID, status: "preparing_prompt" }

function recordingStore(log: string[]): PendingStore & {
  saved: Submission | null
} {
  const store = {
    saved: null as Submission | null,
    savePending(submission: Submission) {
      log.push(`save:${submission.key}`)
      store.saved = submission
    },
    clearPending() {
      log.push("clear")
      store.saved = null
    },
  }
  return store
}

function idempotencyKey(init: RequestInit | undefined): string | undefined {
  const headers = init?.headers as Record<string, string> | undefined
  return headers?.["Idempotency-Key"]
}

describe("createSubmission", () => {
  it("uses a fresh UUID key for every new generation", () => {
    const first = createSubmission(BODY)
    const second = createSubmission(BODY)

    expect(first.key).not.toBe(second.key)
    expect(first.key).toMatch(/^[A-Za-z0-9_-]{16,128}$/)
    expect(first.body).toBe(BODY)
  })
})

describe("toSendOutcome", () => {
  const http = (status: number, code: string, fields: string[] = []) =>
    ({
      ok: false,
      error: { kind: "http", status, code, fields },
    }) satisfies ApiResult<SubmitAccepted>

  it.each([
    [{ ok: true, status: 202, data: ACCEPTED }, { type: "accepted", id: GENERATION_ID, replayed: false }],
    [{ ok: true, status: 200, data: ACCEPTED }, { type: "accepted", id: GENERATION_ID, replayed: true }],
    [http(409, "busy"), { type: "busy" }],
    [http(503, "not_configured"), { type: "not_configured" }],
    [
      http(409, "idempotency_conflict"),
      { type: "rejected", reason: "idempotency_conflict", fields: [] },
    ],
    [
      http(400, "invalid_request", ["seller.productName"]),
      { type: "rejected", reason: "invalid_input", fields: ["seller.productName"] },
    ],
    [http(400, "unknown_asset"), { type: "rejected", reason: "unknown_asset", fields: [] }],
    [http(403, "forbidden_origin"), { type: "rejected", reason: "forbidden_origin", fields: [] }],
    [http(413, "payload_too_large"), { type: "rejected", reason: "unexpected", fields: [] }],
    [http(500, "internal_error"), { type: "unconfirmed" }],
    [{ ok: false, error: { kind: "unreachable" } }, { type: "unconfirmed" }],
    [{ ok: false, error: { kind: "invalid_response", status: 202 } }, { type: "unconfirmed" }],
  ] as const)("maps %o", (result, expected) => {
    expect(toSendOutcome(result as ApiResult<SubmitAccepted>)).toEqual(expected)
  })
})

describe("sendSubmission", () => {
  it("saves the submission before the POST and clears it on a 202", async () => {
    const log: string[] = []
    const store = recordingStore(log)
    const { fetch, calls } = queuedFetch(async () => {
      log.push("post")
      return jsonResponse(202, ACCEPTED)
    })
    const submission = createSubmission(BODY)

    const outcome = await sendSubmission(createApiClient(fetch), store, submission)

    expect(outcome).toEqual({ type: "accepted", id: GENERATION_ID, replayed: false })
    expect(log).toEqual([`save:${submission.key}`, "post", "clear"])
    expect(idempotencyKey(calls[0]?.init)).toBe(submission.key)
  })

  it("clears the pending submission on a refusal the server answered", async () => {
    const store = recordingStore([])
    const { fetch } = queuedFetch(errorResponse(409, "busy"))

    const outcome = await sendSubmission(
      createApiClient(fetch),
      store,
      createSubmission(BODY)
    )

    expect(outcome).toEqual({ type: "busy" })
    expect(store.saved).toBeNull()
  })

  it("keeps it after a network failure, and a retry reuses the same key and body", async () => {
    const store = recordingStore([])
    const { fetch, calls } = queuedFetch(
      new TypeError("Failed to fetch"),
      jsonResponse(200, ACCEPTED)
    )
    const client = createApiClient(fetch)
    const submission = createSubmission(BODY)

    const first = await sendSubmission(client, store, submission)
    expect(first).toEqual({ type: "unconfirmed" })
    expect(store.saved).toEqual(submission)

    // The retry action resends exactly what was saved.
    const pending = store.saved
    if (!pending) throw new Error("pending submission was not kept")
    const retry = await sendSubmission(client, store, pending)

    expect(retry).toEqual({ type: "accepted", id: GENERATION_ID, replayed: true })
    expect(idempotencyKey(calls[1]?.init)).toBe(idempotencyKey(calls[0]?.init))
    expect(calls[1]?.init?.body).toBe(calls[0]?.init?.body)
    expect(store.saved).toBeNull()
  })

  it("uses a new key for a new generation with the same inputs", async () => {
    const store = recordingStore([])
    const { fetch, calls } = queuedFetch(
      jsonResponse(202, ACCEPTED),
      jsonResponse(202, { ...ACCEPTED, id: "second" })
    )
    const client = createApiClient(fetch)

    await sendSubmission(client, store, createSubmission(BODY))
    await sendSubmission(client, store, createSubmission(BODY))

    expect(idempotencyKey(calls[0]?.init)).not.toBe(idempotencyKey(calls[1]?.init))
    expect(calls[0]?.init?.body).toBe(calls[1]?.init?.body)
  })
})
