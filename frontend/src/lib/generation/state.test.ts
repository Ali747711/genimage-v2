import { describe, expect, it } from "vitest"

import { generation } from "@/test/fixtures"

import {
  canGenerate,
  canResend,
  generationReducer,
  INITIAL_GENERATION_STATE,
  isBlockedByUnconfirmed,
  isBusy,
  watchedId,
  type GenerationAction,
  type GenerationState,
} from "./state"
import type { Submission } from "./types"

const SERVER = { mode: "api", readiness: "ready" } as const
const SUBMISSION: Submission = {
  key: "11111111-2222-4333-8444-555555555555",
  body: generation().request,
}

function run(...actions: GenerationAction[]): GenerationState {
  return actions.reduce(generationReducer, INITIAL_GENERATION_STATE)
}

const loaded = (overrides: Partial<Extract<GenerationAction, { type: "load_succeeded" }>> = {}) =>
  ({
    type: "load_succeeded",
    server: SERVER,
    latest: null,
    lastSuccess: null,
    pending: null,
    ...overrides,
  }) as const

describe("generationReducer", () => {
  it("starts loading with Generate off", () => {
    expect(INITIAL_GENERATION_STATE.connection).toBe("loading")
    expect(canGenerate(INITIAL_GENERATION_STATE)).toBe(false)
  })

  it("goes online after config and latest load", () => {
    const state = run(loaded())

    expect(state.connection).toBe("online")
    expect(canGenerate(state)).toBe(true)
  })

  it("keeps Generate off while not configured or unreachable", () => {
    expect(canGenerate(run(loaded({ server: { mode: "api", readiness: "not_configured" } })))).toBe(false)
    expect(canGenerate(run({ type: "load_failed" }))).toBe(false)
    expect(run({ type: "load_failed" }).connection).toBe("unreachable")
  })

  it("seeds an active latest request as busy", () => {
    const active = generation({ status: "generating_image" })
    const state = run(loaded({ latest: active }))

    expect(isBusy(state)).toBe(true)
    expect(watchedId(state)).toBe(active.id)
  })

  it("restores a pending submission as an unconfirmed notice", () => {
    const state = run(loaded({ pending: SUBMISSION }))

    expect(state.notice).toEqual({ kind: "unconfirmed" })
    expect(state.pending).toEqual(SUBMISSION)
  })

  it("stays busy from send until the accepted request's first status", () => {
    const sending = run(loaded(), { type: "send_started", submission: SUBMISSION })
    expect(isBusy(sending)).toBe(true)

    const accepted = generationReducer(sending, {
      type: "send_finished",
      outcome: { type: "accepted", id: "new", replayed: false },
    })
    expect(accepted.pending).toBeNull()
    expect(accepted.awaitingId).toBe("new")
    expect(isBusy(accepted)).toBe(true)

    const running = generationReducer(accepted, {
      type: "generation_received",
      generation: generation({ id: "new", status: "preparing_prompt" }),
    })
    expect(running.awaitingId).toBeNull()
    expect(isBusy(running)).toBe(true)

    const done = generationReducer(running, {
      type: "generation_received",
      generation: generation({ id: "new", status: "completed" }),
    })
    expect(isBusy(done)).toBe(false)
    expect(done.lastSuccess?.id).toBe("new")
  })

  it("keeps the previous success when a later request fails", () => {
    const success = generation({ id: "old", status: "completed" })
    const failed = generation({
      id: "new",
      status: "failed",
      error: {
        stage: "generating_image",
        kind: "refused",
        outcomeUnknown: false,
        mayChargeAgain: true,
      },
    })

    const state = run(
      loaded({ latest: success, lastSuccess: success }),
      { type: "generation_received", generation: failed }
    )

    expect(state.latest?.id).toBe("new")
    expect(state.lastSuccess?.id).toBe("old")
  })

  it.each([
    [{ type: "busy" }, { kind: "busy" }],
    [
      { type: "rejected", reason: "unknown_asset", fields: [] },
      { kind: "rejected", reason: "unknown_asset", fields: [] },
    ],
  ] as const)("shows %o as a notice and clears the pending submission", (outcome, notice) => {
    const state = run(
      loaded(),
      { type: "send_started", submission: SUBMISSION },
      { type: "send_finished", outcome }
    )

    expect(state.notice).toEqual(notice)
    expect(state.pending).toBeNull()
    expect(canGenerate(state)).toBe(true)
  })

  it("switches to not configured on a 503", () => {
    const state = run(
      loaded(),
      { type: "send_started", submission: SUBMISSION },
      { type: "send_finished", outcome: { type: "not_configured" } }
    )

    expect(state.server?.readiness).toBe("not_configured")
    expect(canGenerate(state)).toBe(false)
  })

  it("keeps an unconfirmed submission for a same-key retry", () => {
    const state = run(
      loaded(),
      { type: "send_started", submission: SUBMISSION },
      { type: "send_finished", outcome: { type: "unconfirmed" } }
    )

    expect(state.pending).toBe(SUBMISSION)
    expect(state.notice).toEqual({ kind: "unconfirmed" })
    expect(state.sending).toBe(false)
  })

  it("marks a lost connection and recovers on the next status", () => {
    const active = generation({ status: "generating_image" })
    const lost = run(loaded({ latest: active }), { type: "connection_lost" })
    expect(lost.connection).toBe("lost")
    expect(canGenerate(lost)).toBe(false)

    const retrying = generationReducer(lost, { type: "reconnect_started" })
    expect(retrying.reconnecting).toBe(true)
    expect(generationReducer(retrying, { type: "reconnect_failed" })).toMatchObject({
      connection: "lost",
      reconnecting: false,
    })

    const back = generationReducer(retrying, {
      type: "generation_received",
      generation: generation({ status: "interrupted" }),
    })
    expect(back.connection).toBe("online")
    expect(back.reconnecting).toBe(false)
    expect(canGenerate(back)).toBe(true)
  })

  describe("unconfirmed submission", () => {
    const unconfirmed = () =>
      run(
        loaded(),
        { type: "send_started", submission: SUBMISSION },
        { type: "send_finished", outcome: { type: "unconfirmed" } }
      )

    it("blocks Generate (a new key) but allows Resend (same key)", () => {
      const state = unconfirmed()

      expect(canGenerate(state)).toBe(false)
      expect(canResend(state)).toBe(true)
      expect(isBlockedByUnconfirmed(state)).toBe(true)
    })

    it("blocks Generate after a reload that restored the pending entry", () => {
      const state = run(loaded({ pending: SUBMISSION }))

      expect(canGenerate(state)).toBe(false)
      expect(canResend(state)).toBe(true)
    })

    it("offers neither while the resend is in flight", () => {
      const resending = generationReducer(unconfirmed(), {
        type: "send_started",
        submission: SUBMISSION,
      })

      expect(canGenerate(resending)).toBe(false)
      expect(canResend(resending)).toBe(false)
      expect(isBlockedByUnconfirmed(resending)).toBe(false)
    })

    it("Discard clears it; Generate returns once the GET-only refresh lands", () => {
      const discarded = generationReducer(unconfirmed(), {
        type: "discard_pending",
      })
      expect(discarded.pending).toBeNull()
      expect(discarded.notice).toBeNull()
      // Still off until the refresh shows whether the request landed.
      expect(canGenerate(discarded)).toBe(false)
      expect(canResend(discarded)).toBe(false)

      const refreshed = generationReducer(discarded, loaded())
      expect(refreshed.reconnecting).toBe(false)
      expect(canGenerate(refreshed)).toBe(true)
      expect(isBlockedByUnconfirmed(refreshed)).toBe(false)
    })

    it("a refresh that finds the request running keeps Generate off", () => {
      const discarded = generationReducer(unconfirmed(), {
        type: "discard_pending",
      })
      const refreshed = generationReducer(
        discarded,
        loaded({ latest: generation({ status: "generating_image" }) })
      )

      expect(canGenerate(refreshed)).toBe(false)
      expect(isBusy(refreshed)).toBe(true)
    })
  })
})
