import type { RejectReason, SendOutcome } from "./submission"
import {
  isActiveStage,
  type Generation,
  type ServerInfo,
  type Submission,
} from "./types"

/**
 * Connection to the local API:
 * - `loading`: the first config/latest read has not finished.
 * - `unreachable`: that read failed; Generate stays off until a reconnect.
 * - `lost`: status polling hit its failure limit mid-request.
 */
export type Connection = "loading" | "online" | "unreachable" | "lost"

/** Feedback for the last Generate click, shown above the result. */
export type SubmitNotice =
  | { kind: "busy" }
  /** No confirmation from the server; a same-key retry is offered. */
  | { kind: "unconfirmed" }
  | { kind: "rejected"; reason: RejectReason; fields: readonly string[] }

export interface GenerationState {
  connection: Connection
  reconnecting: boolean
  server: ServerInfo | null
  /** Most recent request (any status), from the server. */
  latest: Generation | null
  /** Most recent completed request; stays visible after later failures. */
  lastSuccess: Generation | null
  /** A POST is in flight. */
  sending: boolean
  /** Accepted by the server; its first status read has not arrived yet. */
  awaitingId: string | null
  /** The unconfirmed submission a retry would resend (same key and body). */
  pending: Submission | null
  notice: SubmitNotice | null
}

export const INITIAL_GENERATION_STATE: GenerationState = {
  connection: "loading",
  reconnecting: false,
  server: null,
  latest: null,
  lastSuccess: null,
  sending: false,
  awaitingId: null,
  pending: null,
  notice: null,
}

export type GenerationAction =
  | {
      type: "load_succeeded"
      server: ServerInfo
      latest: Generation | null
      lastSuccess: Generation | null
      pending: Submission | null
    }
  | { type: "load_failed" }
  | { type: "send_started"; submission: Submission }
  | { type: "send_finished"; outcome: SendOutcome }
  | { type: "generation_received"; generation: Generation }
  | { type: "connection_lost" }
  | { type: "reconnect_started" }
  | { type: "reconnect_failed" }
  /** Forget the unconfirmed submission; a GET-only refresh follows. */
  | { type: "discard_pending" }

function finishSend(
  state: GenerationState,
  outcome: SendOutcome
): GenerationState {
  const settled = { ...state, sending: false, pending: null, notice: null }
  switch (outcome.type) {
    case "accepted":
      return { ...settled, awaitingId: outcome.id }
    case "busy":
      return { ...settled, notice: { kind: "busy" } }
    case "not_configured":
      return {
        ...settled,
        server: state.server && { ...state.server, readiness: "not_configured" },
      }
    case "rejected":
      return {
        ...settled,
        notice: {
          kind: "rejected",
          reason: outcome.reason,
          fields: outcome.fields,
        },
      }
    case "unconfirmed":
      // Keep the pending submission: only its retry may reuse the key.
      return { ...state, sending: false, notice: { kind: "unconfirmed" } }
  }
}

function receive(
  state: GenerationState,
  generation: Generation
): GenerationState {
  return {
    ...state,
    connection: "online",
    reconnecting: false,
    latest: generation,
    lastSuccess:
      generation.status === "completed" ? generation : state.lastSuccess,
    awaitingId: state.awaitingId === generation.id ? null : state.awaitingId,
  }
}

export function generationReducer(
  state: GenerationState,
  action: GenerationAction
): GenerationState {
  switch (action.type) {
    case "load_succeeded":
      return {
        ...state,
        connection: "online",
        reconnecting: false,
        server: action.server,
        latest: action.latest,
        lastSuccess: action.lastSuccess,
        pending: action.pending,
        notice: action.pending ? { kind: "unconfirmed" } : null,
      }
    case "load_failed":
      return { ...state, connection: "unreachable", reconnecting: false }
    case "send_started":
      return {
        ...state,
        sending: true,
        pending: action.submission,
        notice: null,
      }
    case "send_finished":
      return finishSend(state, action.outcome)
    case "generation_received":
      return receive(state, action.generation)
    case "connection_lost":
      return { ...state, connection: "lost", reconnecting: false }
    case "reconnect_started":
      return { ...state, reconnecting: true }
    case "reconnect_failed":
      return { ...state, reconnecting: false }
    case "discard_pending":
      // `reconnecting` keeps Generate off until the refresh shows whether
      // the forgotten request reached the server after all.
      return { ...state, pending: null, notice: null, reconnecting: true }
  }
}

/** A request is being sent, awaited or run: Generate must stay off. */
export function isBusy(state: GenerationState): boolean {
  return (
    state.sending ||
    state.awaitingId !== null ||
    (state.latest !== null && isActiveStage(state.latest.status))
  )
}

function isOnlineAndReady(state: GenerationState): boolean {
  return (
    state.connection === "online" &&
    state.server?.readiness === "ready" &&
    !state.reconnecting &&
    !isBusy(state)
  )
}

/**
 * A new request (new idempotency key) may be sent. Not while a submission
 * is unconfirmed: if it reached the server and already finished, a fresh key
 * would be a second paid call (PRD §9.2). Resend or Discard comes first.
 */
export function canGenerate(state: GenerationState): boolean {
  return state.pending === null && isOnlineAndReady(state)
}

/** The unconfirmed submission may be resent with its original key and body. */
export function canResend(state: GenerationState): boolean {
  return state.pending !== null && isOnlineAndReady(state)
}

/** Generate is held back only by an unconfirmed submission. */
export function isBlockedByUnconfirmed(state: GenerationState): boolean {
  return state.pending !== null && !state.sending
}

/** The request a reconnect should read. */
export function watchedId(state: GenerationState): string | null {
  return state.awaitingId ?? state.latest?.id ?? null
}
