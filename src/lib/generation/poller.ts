import type { ApiResult } from "@/lib/api/http"

import { isActiveStage, type Generation } from "./types"

/** PRD §9.1: poll about every two seconds, only while the request is active. */
export const POLL_INTERVAL_MS = 2000

/**
 * Consecutive failed reads before giving up (about 10 s at the default
 * interval). A backend restart usually recovers within this window; past it,
 * the UI offers a manual, read-only reconnect instead of spinning forever.
 */
export const MAX_POLL_FAILURES = 5

export interface PollOptions {
  id: string
  fetchGeneration: (
    id: string,
    signal: AbortSignal
  ) => Promise<ApiResult<Generation>>
  onUpdate: (generation: Generation) => void
  /** Called once when the failure limit is reached; polling has stopped. */
  onLost: () => void
  /** Read now instead of after the first interval (just after a submit). */
  immediate?: boolean
  intervalMs?: number
  maxFailures?: number
}

/**
 * Reads one generation until it reaches a terminal status. Requests never
 * overlap: the next one is scheduled only after the previous one settles.
 * Returns `stop`, which cancels the timer and any request in flight.
 */
export function pollGeneration({
  id,
  fetchGeneration,
  onUpdate,
  onLost,
  immediate = false,
  intervalMs = POLL_INTERVAL_MS,
  maxFailures = MAX_POLL_FAILURES,
}: PollOptions): () => void {
  let stopped = false
  let failures = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | null = null

  const schedule = () => {
    timer = setTimeout(() => void tick(), intervalMs)
  }

  const handle = (result: ApiResult<Generation>) => {
    if (result.ok) {
      failures = 0
      onUpdate(result.data)
      if (isActiveStage(result.data.status)) schedule()
      return
    }
    failures += 1
    if (failures >= maxFailures) {
      stopped = true
      onLost()
      return
    }
    schedule()
  }

  async function tick() {
    controller = new AbortController()
    const result = await fetchGeneration(id, controller.signal).catch(
      // The client returns typed failures; a rejection here is a bug, but it
      // still counts as a failed read rather than an unhandled rejection.
      (): ApiResult<Generation> => ({ ok: false, error: { kind: "unreachable" } })
    )
    controller = null
    if (!stopped) handle(result)
  }

  if (immediate) void tick()
  else schedule()

  return () => {
    stopped = true
    clearTimeout(timer)
    controller?.abort()
  }
}
