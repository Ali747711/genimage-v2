import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createApiClient } from "@/lib/api/client"
import type { ApiResult } from "@/lib/api/http"
import {
  completedView,
  GENERATION_ID,
  generationView,
  jsonResponse,
  queuedFetch,
} from "@/test/fixtures"

import { MAX_POLL_FAILURES, POLL_INTERVAL_MS, pollGeneration } from "./poller"
import type { Generation } from "./types"

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function track() {
  const updates: Generation[] = []
  const onUpdate = (generation: Generation) => {
    updates.push(generation)
  }
  const onLost = vi.fn()
  return { updates, onUpdate, onLost }
}

describe("pollGeneration", () => {
  it("polls about every 2 s while active and stops on a terminal status", async () => {
    const { fetch, calls } = queuedFetch(
      jsonResponse(200, generationView({ status: "preparing_prompt" })),
      jsonResponse(200, generationView({ status: "generating_image" })),
      jsonResponse(200, completedView())
    )
    const { updates, onUpdate, onLost } = track()
    pollGeneration({
      id: GENERATION_ID,
      fetchGeneration: createApiClient(fetch).getGeneration,
      onUpdate,
      onLost,
    })

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS - 1)
    expect(calls).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
    expect(updates.map((update) => update.status)).toEqual([
      "preparing_prompt",
      "generating_image",
      "completed",
    ])

    // Terminal: no further reads, ever.
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 10)
    expect(calls).toHaveLength(3)
    expect(calls.every((call) => call.init?.method === undefined)).toBe(true)
    expect(onLost).not.toHaveBeenCalled()
  })

  it("reads immediately after a submit when asked", async () => {
    const { fetch, calls } = queuedFetch(jsonResponse(200, completedView()))
    const { updates, onUpdate, onLost } = track()

    pollGeneration({
      id: GENERATION_ID,
      fetchGeneration: createApiClient(fetch).getGeneration,
      onUpdate,
      onLost,
      immediate: true,
    })
    await vi.advanceTimersByTimeAsync(0)

    expect(calls).toHaveLength(1)
    expect(updates[0]?.status).toBe("completed")
  })

  it("stops on stop() (unmount) and cancels the request in flight", async () => {
    let signal: AbortSignal | undefined
    const fetchGeneration = vi.fn(
      (_id: string, requestSignal: AbortSignal) =>
        new Promise<ApiResult<Generation>>(() => {
          signal = requestSignal
        })
    )
    const { onUpdate, onLost } = track()

    const stop = pollGeneration({
      id: GENERATION_ID,
      fetchGeneration,
      onUpdate,
      onLost,
    })
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(fetchGeneration).toHaveBeenCalledTimes(1)

    stop()
    expect(signal?.aborted).toBe(true)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 10)
    expect(fetchGeneration).toHaveBeenCalledTimes(1)
  })

  it("stop() before the first tick prevents any request", async () => {
    const fetchGeneration = vi.fn()
    const { onUpdate, onLost } = track()

    const stop = pollGeneration({ id: GENERATION_ID, fetchGeneration, onUpdate, onLost })
    stop()
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5)

    expect(fetchGeneration).not.toHaveBeenCalled()
  })

  it("drops a response that arrives after stop()", async () => {
    let resolve: (result: ApiResult<Generation>) => void = () => {}
    const fetchGeneration = vi.fn(
      () =>
        new Promise<ApiResult<Generation>>((settle) => {
          resolve = settle
        })
    )
    const { updates, onUpdate, onLost } = track()

    const stop = pollGeneration({
      id: GENERATION_ID,
      fetchGeneration,
      onUpdate,
      onLost,
      immediate: true,
    })
    stop()
    resolve({ ok: false, error: { kind: "unreachable" } })
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 5)

    expect(updates).toHaveLength(0)
    expect(onLost).not.toHaveBeenCalled()
  })

  it("gives up after a bounded number of failed reads", async () => {
    const failures = Array.from({ length: MAX_POLL_FAILURES }, () =>
      new TypeError("Failed to fetch")
    )
    const { fetch, calls } = queuedFetch(...failures)
    const { onUpdate, onLost } = track()

    pollGeneration({
      id: GENERATION_ID,
      fetchGeneration: createApiClient(fetch).getGeneration,
      onUpdate,
      onLost,
    })
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * (MAX_POLL_FAILURES + 5))

    expect(calls).toHaveLength(MAX_POLL_FAILURES)
    expect(onLost).toHaveBeenCalledTimes(1)
  })

  it("resets the failure count after a successful read", async () => {
    const { fetch, calls } = queuedFetch(
      ...Array.from({ length: MAX_POLL_FAILURES - 1 }, () => new TypeError("x")),
      jsonResponse(200, generationView({ status: "generating_image" })),
      ...Array.from({ length: MAX_POLL_FAILURES - 1 }, () => new TypeError("x")),
      jsonResponse(200, completedView())
    )
    const { updates, onUpdate, onLost } = track()

    pollGeneration({
      id: GENERATION_ID,
      fetchGeneration: createApiClient(fetch).getGeneration,
      onUpdate,
      onLost,
    })
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * MAX_POLL_FAILURES * 3)

    expect(onLost).not.toHaveBeenCalled()
    expect(calls).toHaveLength(MAX_POLL_FAILURES * 2)
    expect(updates.at(-1)?.status).toBe("completed")
  })

  it("counts a rejected read as a failure instead of crashing", async () => {
    const fetchGeneration = vi.fn(() => Promise.reject(new Error("bug")))
    const { onUpdate, onLost } = track()

    pollGeneration({
      id: GENERATION_ID,
      fetchGeneration,
      onUpdate,
      onLost,
      maxFailures: 2,
    })
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 4)

    expect(fetchGeneration).toHaveBeenCalledTimes(2)
    expect(onLost).toHaveBeenCalledTimes(1)
  })
})
