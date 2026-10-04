import type {
  Generation,
  GenerationClient,
  LatestGenerations,
  ServerInfo,
  StoredAsset,
  Submission,
  UploadRole,
} from "@/lib/generation/types"

import { requestFromInputs } from "./generation-request"
import {
  failure,
  mapResult,
  requestJson,
  type ApiResult,
  type FetchLike,
} from "./http"
import {
  assetViewSchema,
  generationViewSchema,
  latestGenerationsSchema,
  serverConfigSchema,
  submitResponseSchema,
  type GenerationViewWire,
} from "./schemas"

/**
 * The typed client for the local NestJS API (`/api/*`, proxied by Vite in
 * development). It reads, uploads and submits; it never retries on its own.
 */

const IDEMPOTENCY_HEADER = "Idempotency-Key"

/** Where a completed generation's file is saved from; no provider call. */
export function generationDownloadUrl(id: string): string {
  return `/api/generations/${encodeURIComponent(id)}/download`
}

function generationUrl(id: string): string {
  return `/api/generations/${encodeURIComponent(id)}`
}

/** Maps the wire view onto the UI model; the server's error text is dropped. */
export function toGeneration(view: GenerationViewWire): Generation {
  const { error } = view
  return {
    id: view.id,
    source: view.source,
    status: view.status,
    startedAt: view.startedAt,
    durationMs: view.durationMs,
    prompt: view.prompt,
    conceptSummary: view.conceptSummary,
    warnings: view.warnings,
    settings: view.settings,
    output: view.output,
    error: error && {
      stage: error.stage,
      kind: error.kind,
      outcomeUnknown: error.outcomeUnknown,
      mayChargeAgain: error.mayChargeAgain,
    },
    request: requestFromInputs(view.inputs),
  }
}

/** Download links must be this generation's own route. */
function hasOwnDownload(view: GenerationViewWire): boolean {
  return (
    view.output === null ||
    view.output.downloadUrl === generationDownloadUrl(view.id)
  )
}

function toGenerationResult(
  result: ApiResult<GenerationViewWire>
): ApiResult<Generation> {
  if (result.ok && !hasOwnDownload(result.data)) {
    return failure({ kind: "invalid_response", status: result.status })
  }
  return mapResult(result, toGeneration)
}

export function createApiClient(
  // Wrapped so `fetch` is never called detached from `globalThis`.
  fetchImpl: FetchLike = (input, init) => globalThis.fetch(input, init)
): GenerationClient {
  return {
    async loadConfig(signal) {
      const result = await requestJson(
        fetchImpl,
        "/api/config",
        { signal },
        serverConfigSchema
      )
      return mapResult(result, (config): ServerInfo => ({
        mode: config.mode,
        readiness: config.readiness,
      }))
    },

    async loadLatest(signal) {
      const result = await requestJson(
        fetchImpl,
        "/api/generations/latest",
        { signal },
        latestGenerationsSchema
      )
      if (
        result.ok &&
        [result.data.latest, result.data.latestSuccessful].some(
          (view) => view !== null && !hasOwnDownload(view)
        )
      ) {
        return failure({ kind: "invalid_response", status: result.status })
      }
      return mapResult(result, (data): LatestGenerations => ({
        latest: data.latest && toGeneration(data.latest),
        lastSuccess:
          data.latestSuccessful && toGeneration(data.latestSuccessful),
      }))
    },

    async getGeneration(id, signal) {
      const result = await requestJson(
        fetchImpl,
        generationUrl(id),
        { signal },
        generationViewSchema
      )
      return toGenerationResult(result)
    },

    submit({ key, body }: Submission) {
      return requestJson(
        fetchImpl,
        "/api/generations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            [IDEMPOTENCY_HEADER]: key,
          },
          body: JSON.stringify(body),
        },
        submitResponseSchema
      )
    },

    async uploadAsset(file: File, role: UploadRole, signal?: AbortSignal) {
      const form = new FormData()
      form.append("role", role)
      form.append("file", file, file.name)
      const result = await requestJson(
        fetchImpl,
        "/api/assets",
        { method: "POST", body: form, signal },
        assetViewSchema
      )
      // The server must have stored it under the role we asked for.
      if (result.ok && result.data.role !== role) {
        return failure({ kind: "invalid_response", status: result.status })
      }
      return mapResult(result, (asset): StoredAsset => ({
        id: asset.id,
        url: asset.url,
        name: file.name,
        width: asset.width,
        height: asset.height,
        mimeType: asset.mimeType,
        bytes: asset.bytes,
      }))
    },
  }
}

/** The app's single client instance. */
export const apiClient = createApiClient()
