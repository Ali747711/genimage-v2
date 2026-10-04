import { isSameRequest } from "@/lib/api/generation-request"

import type { Generation, Submission } from "./types"

/**
 * After a reload, a stored unconfirmed submission is dropped when the
 * server's latest request is exactly that submission — active or terminal
 * (completed, failed, interrupted): the POST landed before the reload, so a
 * retry would only replay it. Otherwise it stays, for an explicit Resend or
 * Discard; it is never resent automatically.
 */
export function unresolvedPending(
  stored: Submission | null,
  latest: Generation | null
): Submission | null {
  if (!stored || !latest) return stored
  return isSameRequest(latest.request, stored.body) ? null : stored
}
