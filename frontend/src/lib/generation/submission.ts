import type { ApiResult } from "@/lib/api/http"

import type {
  GenerationClient,
  GenerationRequestBody,
  Submission,
  SubmitAccepted,
} from "./types"

/** Why the server refused a submission it did answer. */
export type RejectReason =
  | "invalid_input"
  | "unknown_asset"
  | "wrong_asset_role"
  | "unknown_gallery_id"
  | "combined_too_large"
  | "idempotency_conflict"
  | "forbidden_origin"
  | "unexpected"

export type SendOutcome =
  /** 202 created, or 200 replay of the same key and body. */
  | { type: "accepted"; id: string; replayed: boolean }
  | { type: "busy" }
  | { type: "not_configured" }
  | {
      type: "rejected"
      reason: RejectReason
      /** Server field paths, e.g. `seller.productName`; never values. */
      fields: readonly string[]
    }
  /**
   * The server never confirmed it: no response, or a 5xx other than
   * "not configured". Only an explicit retry may resend, with the same key.
   */
  | { type: "unconfirmed" }

/** Where the in-flight submission is kept so a retry survives a reload. */
export interface PendingStore {
  savePending(submission: Submission): void
  clearPending(): void
}

/** A fresh key for every Generate / Generate another click (PRD §9.2). */
export function createSubmission(
  body: GenerationRequestBody,
  newKey: () => string = () => crypto.randomUUID()
): Submission {
  return { key: newKey(), body }
}

const REJECT_REASONS: ReadonlyMap<string, RejectReason> = new Map<
  string,
  RejectReason
>([
  ["invalid_request", "invalid_input"],
  ["invalid_json", "invalid_input"],
  ["invalid_idempotency_key", "invalid_input"],
  ["unsupported_media_type", "invalid_input"],
  ["unknown_asset", "unknown_asset"],
  ["wrong_asset_role", "wrong_asset_role"],
  ["unknown_gallery_id", "unknown_gallery_id"],
  ["combined_too_large", "combined_too_large"],
  ["idempotency_conflict", "idempotency_conflict"],
  ["forbidden_origin", "forbidden_origin"],
])

const UNCONFIRMED: SendOutcome = { type: "unconfirmed" }

export function toSendOutcome(result: ApiResult<SubmitAccepted>): SendOutcome {
  if (result.ok) {
    return {
      type: "accepted",
      id: result.data.id,
      replayed: result.status === 200,
    }
  }
  const { error } = result
  // Unreadable success bodies are unconfirmed too: the row may exist, and a
  // same-key retry returns its ID without creating another.
  if (error.kind !== "http") return UNCONFIRMED
  if (error.code === "busy") return { type: "busy" }
  if (error.code === "not_configured") return { type: "not_configured" }
  if (error.status >= 500) return UNCONFIRMED
  return {
    type: "rejected",
    reason: REJECT_REASONS.get(error.code) ?? "unexpected",
    fields: error.fields,
  }
}

/**
 * Sends one submission. It is saved as pending first and cleared once the
 * server confirms or refuses it, so an unconfirmed send can be retried with
 * the same key and body — even after a reload — but is never resent
 * automatically.
 */
export async function sendSubmission(
  client: Pick<GenerationClient, "submit">,
  store: PendingStore,
  submission: Submission
): Promise<SendOutcome> {
  store.savePending(submission)
  const outcome = toSendOutcome(await client.submit(submission))
  if (outcome.type !== "unconfirmed") store.clearPending()
  return outcome
}
