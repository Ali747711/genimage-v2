import type { z } from "zod/mini"

import { errorBodySchema } from "./schemas"

/**
 * Why a request did not produce the expected body. Raw server or network
 * messages are deliberately dropped: the UI shows localized text per kind.
 */
export type ApiFailure =
  /** No answer from the local API: network error, or the dev proxy answered for it. */
  | { kind: "unreachable" }
  /** The caller cancelled the request (replace, remove, unmount). */
  | { kind: "aborted" }
  /** The API answered with an unexpected body. */
  | { kind: "invalid_response"; status: number }
  /** The API answered with its error envelope. */
  | {
      kind: "http"
      status: number
      code: string
      fields: readonly string[]
    }

export type ApiResult<T> =
  { ok: true; status: number; data: T } | { ok: false; error: ApiFailure }

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

const UNREACHABLE: ApiFailure = { kind: "unreachable" }
const ABORTED: ApiFailure = { kind: "aborted" }

type BodyRead = { ok: true; value: unknown } | { ok: false }

async function readJsonBody(response: Response): Promise<BodyRead> {
  try {
    const text = await response.text()
    return { ok: true, value: JSON.parse(text) }
  } catch {
    // Empty, non-JSON or interrupted bodies are classified by the caller.
    return { ok: false }
  }
}

export function failure<T>(error: ApiFailure): ApiResult<T> {
  return { ok: false, error }
}

/**
 * Maps a non-2xx response. Every error from the NestJS API carries the
 * `{ error: { code, message, fields? } }` envelope, so anything else (for
 * example the Vite proxy's empty 500 while the backend is down) means the API
 * itself never answered.
 */
function toErrorResult<T>(status: number, body: BodyRead): ApiResult<T> {
  const envelope = body.ok ? errorBodySchema.safeParse(body.value) : null
  if (!envelope?.success) return failure(UNREACHABLE)
  const { code, fields = [] } = envelope.data.error
  return failure({
    kind: "http",
    status,
    code,
    fields: fields.map((issue) => issue.field),
  })
}

/** One JSON request to the local API, validated against `schema`. */
export async function requestJson<T>(
  fetchImpl: FetchLike,
  path: string,
  init: RequestInit,
  schema: z.ZodMiniType<T>
): Promise<ApiResult<T>> {
  let response: Response
  try {
    response = await fetchImpl(path, {
      ...init,
      headers: { Accept: "application/json", ...init.headers },
    })
  } catch {
    // fetch rejects only for network failures and aborts; neither has a
    // useful message for the seller.
    return failure(init.signal?.aborted ? ABORTED : UNREACHABLE)
  }

  const body = await readJsonBody(response)
  if (init.signal?.aborted) return failure(ABORTED)
  if (!response.ok) return toErrorResult(response.status, body)
  if (!body.ok)
    return failure({ kind: "invalid_response", status: response.status })

  const parsed = schema.safeParse(body.value)
  return parsed.success
    ? { ok: true, status: response.status, data: parsed.data }
    : failure({ kind: "invalid_response", status: response.status })
}

/** Transforms a successful result's data; failures pass through unchanged. */
export function mapResult<T, U>(
  result: ApiResult<T>,
  transform: (data: T) => U
): ApiResult<U> {
  return result.ok
    ? { ok: true, status: result.status, data: transform(result.data) }
    : result
}
