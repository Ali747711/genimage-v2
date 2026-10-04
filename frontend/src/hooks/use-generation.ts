import { useCallback, useEffect, useReducer, useRef } from "react"

import { buildGenerationRequest } from "@/lib/api/generation-request"
import { pollGeneration } from "@/lib/generation/poller"
import { unresolvedPending } from "@/lib/generation/recovery"
import {
  canGenerate,
  canResend,
  generationReducer,
  INITIAL_GENERATION_STATE,
  isBlockedByUnconfirmed,
  isBusy,
  watchedId,
  type Connection,
  type SubmitNotice,
} from "@/lib/generation/state"
import {
  createSubmission,
  sendSubmission,
  type PendingStore,
} from "@/lib/generation/submission"
import {
  isActiveStage,
  type AppMode,
  type Generation,
  type GenerationClient,
  type GenerationInput,
  type Readiness,
  type Submission,
} from "@/lib/generation/types"
import { toResultView, type ResultView } from "@/lib/generation/view"

export interface GenerationController {
  connection: Connection
  reconnecting: boolean
  /** Null until `/api/config` has been read. */
  mode: AppMode | null
  readiness: Readiness | null
  notice: SubmitNotice | null
  view: ResultView
  /** A request is being sent, awaited or run. */
  isActive: boolean
  /** False while a submission is unconfirmed: Resend or Discard first. */
  canGenerate: boolean
  canRetrySend: boolean
  /** Generate is off only because a submission is unconfirmed. */
  blockedByUnconfirmed: boolean
  /** Sends a new request (new key). False when it was not sent. */
  start: (input: GenerationInput) => boolean
  /** Resends the unconfirmed submission with its original key and body. */
  retrySend: () => boolean
  /** Forgets the unconfirmed submission, then re-reads config and latest (GETs only). */
  discardPending: () => void
  /** Read-only: re-reads config/latest or the followed request. */
  reconnect: () => void
}

export interface RecoveryStore extends PendingStore {
  readPending(): Submission | null
}

/**
 * The generation flow against the local API: load config and the latest
 * request, submit with an idempotency key, then poll only while active.
 * Nothing here sends a POST except an explicit Generate or retry click.
 */
export function useGeneration(
  client: GenerationClient,
  store: RecoveryStore
): GenerationController {
  const [state, dispatch] = useReducer(
    generationReducer,
    INITIAL_GENERATION_STATE
  )
  const stopPollRef = useRef<(() => void) | null>(null)
  const loadRef = useRef<AbortController | null>(null)
  // Set synchronously on submit so a double click cannot send two requests
  // before React re-renders the disabled button.
  const inFlightRef = useRef(false)
  const disposedRef = useRef(false)

  const stopPolling = useCallback(() => {
    stopPollRef.current?.()
    stopPollRef.current = null
  }, [])

  const receive = useCallback((generation: Generation) => {
    inFlightRef.current = isActiveStage(generation.status)
    dispatch({ type: "generation_received", generation })
  }, [])

  const watch = useCallback(
    (id: string, immediate: boolean) => {
      stopPolling()
      if (disposedRef.current) return
      stopPollRef.current = pollGeneration({
        id,
        immediate,
        fetchGeneration: client.getGeneration,
        onUpdate: receive,
        onLost: () => dispatch({ type: "connection_lost" }),
      })
    },
    [client, receive, stopPolling]
  )

  const load = useCallback(async () => {
    loadRef.current?.abort()
    const controller = new AbortController()
    loadRef.current = controller
    const { signal } = controller

    const config = await client.loadConfig(signal)
    if (signal.aborted) return
    const latest = config.ok ? await client.loadLatest(signal) : null
    if (signal.aborted) return
    if (!config.ok || !latest?.ok) {
      dispatch({ type: "load_failed" })
      return
    }

    const stored = store.readPending()
    const pending = unresolvedPending(stored, latest.data.latest)
    if (stored && !pending) store.clearPending()
    const current = latest.data.latest
    const running = current !== null && isActiveStage(current.status)
    inFlightRef.current = running
    dispatch({
      type: "load_succeeded",
      server: config.data,
      latest: current,
      lastSuccess: latest.data.lastSuccess,
      pending,
    })
    if (running) watch(current.id, false)
  }, [client, store, watch])

  useEffect(() => {
    disposedRef.current = false
    void load()
    return () => {
      disposedRef.current = true
      loadRef.current?.abort()
      stopPolling()
    }
  }, [load, stopPolling])

  const send = useCallback(
    async (submission: Submission) => {
      dispatch({ type: "send_started", submission })
      const outcome = await sendSubmission(client, store, submission)
      if (disposedRef.current) return
      dispatch({ type: "send_finished", outcome })
      if (outcome.type === "accepted") watch(outcome.id, true)
      else inFlightRef.current = false
    },
    [client, store, watch]
  )

  const start = useCallback(
    (input: GenerationInput) => {
      if (inFlightRef.current || !canGenerate(state)) return false
      inFlightRef.current = true
      void send(createSubmission(buildGenerationRequest(input)))
      return true
    },
    [send, state]
  )

  const retrySend = useCallback(() => {
    const { pending } = state
    if (!pending || inFlightRef.current || !canResend(state)) return false
    inFlightRef.current = true
    void send(pending)
    return true
  }, [send, state])

  const discardPending = useCallback(() => {
    if (!state.pending || inFlightRef.current || state.reconnecting) return
    store.clearPending()
    dispatch({ type: "discard_pending" })
    // GET-only refresh: shows whether the forgotten request landed after all.
    void load()
  }, [load, state.pending, state.reconnecting, store])

  const reconnect = useCallback(async () => {
    if (state.reconnecting) return
    if (state.connection === "unreachable") {
      dispatch({ type: "reconnect_started" })
      await load()
      return
    }
    const id = watchedId(state)
    if (state.connection !== "lost" || !id) return
    dispatch({ type: "reconnect_started" })
    const result = await client.getGeneration(id)
    if (disposedRef.current) return
    if (!result.ok) {
      dispatch({ type: "reconnect_failed" })
      return
    }
    receive(result.data)
    if (isActiveStage(result.data.status)) watch(id, false)
  }, [client, load, receive, state, watch])

  return {
    connection: state.connection,
    reconnecting: state.reconnecting,
    mode: state.server?.mode ?? null,
    readiness: state.server?.readiness ?? null,
    notice: state.notice,
    view: toResultView(state.latest, state.lastSuccess),
    isActive: isBusy(state),
    canGenerate: canGenerate(state),
    canRetrySend: canResend(state),
    blockedByUnconfirmed: isBlockedByUnconfirmed(state),
    start,
    retrySend,
    discardPending,
    reconnect: () => void reconnect(),
  }
}
