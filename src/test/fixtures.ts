import type { FetchLike } from "@/lib/api/http"
import type { GenerationViewWire } from "@/lib/api/schemas"
import type { Generation } from "@/lib/generation/types"
import type { StorageLike } from "@/lib/session/session-store"

/** Test-only builders. Shapes follow backend `src/libs/types/*.ts`. */

export const GENERATION_ID = "5d3c9a52-6f0e-4d39-9b7e-1f1c2b3a4d5e"
export const PRODUCT_ID = "0b9e1f6c-2a4d-4c1e-8f7a-3d2b1c0e9f8a"
export const INSPIRATION_ID = "7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d"
export const OUTPUT_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d"

function assetView(id: string, role: "product" | "inspiration") {
  return {
    id,
    role,
    url: `/api/assets/${id}`,
    mimeType: "image/png" as const,
    width: 360,
    height: 360,
    bytes: 52_000,
  }
}

export function generationView(
  overrides: Partial<GenerationViewWire> = {}
): GenerationViewWire {
  return {
    id: GENERATION_ID,
    source: "fixture",
    status: "preparing_prompt",
    startedAt: "2026-10-04T04:17:43.123Z",
    durationMs: null,
    inputs: {
      product: assetView(PRODUCT_ID, "product"),
      inspiration: { ...assetView(INSPIRATION_ID, "inspiration"), galleryId: null },
      seller: {
        productName: "Rose Eau",
        creativeInstructions: "Pink floral editorial",
        posterLanguage: "uz",
      },
    },
    prompt: null,
    conceptSummary: null,
    warnings: [],
    settings: {
      model: "fixture-image-model",
      size: "1024x1280",
      quality: "high",
      format: "png",
    },
    output: null,
    error: null,
    ...overrides,
  }
}

export function completedView(
  overrides: Partial<GenerationViewWire> = {}
): GenerationViewWire {
  return generationView({
    status: "completed",
    durationMs: 4300,
    prompt: "Final prompt",
    conceptSummary: "A pink editorial scene",
    warnings: ["Fixture output"],
    output: {
      url: `/api/assets/${OUTPUT_ID}`,
      downloadUrl: `/api/generations/${GENERATION_ID}/download`,
      fileName: "genimage-20261004-041743-5d3c9a52.png",
      width: 1024,
      height: 1280,
    },
    ...overrides,
  })
}

/** A UI-model generation (already mapped). */
export function generation(overrides: Partial<Generation> = {}): Generation {
  return {
    id: GENERATION_ID,
    source: "fixture",
    status: "preparing_prompt",
    startedAt: "2026-10-04T04:17:43.123Z",
    durationMs: null,
    prompt: null,
    conceptSummary: null,
    warnings: [],
    settings: {
      model: "fixture-image-model",
      size: "1024x1280",
      quality: "high",
      format: "png",
    },
    output: null,
    error: null,
    request: {
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      seller: {
        productName: "Rose Eau",
        creativeInstructions: "Pink floral editorial",
        posterLanguage: "uz",
      },
    },
    ...overrides,
  }
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

export function errorResponse(
  status: number,
  code: string,
  fields?: { field: string; message: string }[]
): Response {
  return jsonResponse(status, {
    error: { code, message: `server text for ${code}`, ...(fields && { fields }) },
  })
}

export interface RecordedRequest {
  url: string
  init: RequestInit | undefined
}

/** A fetch double that answers from a queue and records every call. */
export function queuedFetch(
  ...responses: (Response | Error | (() => Promise<Response>))[]
): { fetch: FetchLike; calls: RecordedRequest[] } {
  const calls: RecordedRequest[] = []
  const queue = [...responses]
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, init })
    const next = queue.shift()
    if (!next) throw new Error(`Unexpected request to ${url}`)
    if (next instanceof Error) throw next
    return typeof next === "function" ? next() : next
  }
  return { fetch, calls }
}

/** In-memory Web Storage double. */
export function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    removeItem: (key) => {
      data.delete(key)
    },
  }
}
