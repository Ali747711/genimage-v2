import { describe, expect, it } from "vitest"

import {
  completedView,
  errorResponse,
  GENERATION_ID,
  generationView,
  INSPIRATION_ID,
  jsonResponse,
  PRODUCT_ID,
  queuedFetch,
} from "@/test/fixtures"

import { createApiClient, generationDownloadUrl, toGeneration } from "./client"

const CONFIG = {
  readiness: "ready",
  mode: "fixture",
  limits: {
    maxFileBytes: 10_485_760,
    maxCombinedBytes: 20_971_520,
    maxPixels: 30_000_000,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    textUnit: "code_points",
    text: {
      productName: 120,
      productDetails: 1500,
      exactText: 400,
      creativeInstructions: 1500,
    },
  },
  output: { width: 1024, height: 1280, aspectRatio: "4:5", format: "png" },
  languages: ["uz", "ru"],
  gallery: [{ id: "oval-mirror", width: 563, height: 704 }],
}

describe("loadConfig", () => {
  it("reads mode and readiness from /api/config", async () => {
    const { fetch, calls } = queuedFetch(jsonResponse(200, CONFIG))

    const result = await createApiClient(fetch).loadConfig()

    expect(calls[0]?.url).toBe("/api/config")
    expect(result).toEqual({
      ok: true,
      status: 200,
      data: { mode: "fixture", readiness: "ready" },
    })
  })

  it("rejects an unknown mode", async () => {
    const { fetch } = queuedFetch(jsonResponse(200, { ...CONFIG, mode: "live" }))

    const result = await createApiClient(fetch).loadConfig()

    expect(result.ok).toBe(false)
  })
})

describe("getGeneration", () => {
  it("maps the view and drops the server's error message", async () => {
    const view = generationView({
      status: "failed",
      durationMs: 2000,
      error: {
        stage: "generating_image",
        kind: "refused",
        outcomeUnknown: false,
        mayChargeAgain: true,
        message: "Raw provider text that must not reach the UI",
      },
    })
    const { fetch, calls } = queuedFetch(jsonResponse(200, view))

    const result = await createApiClient(fetch).getGeneration(GENERATION_ID)

    expect(calls[0]?.url).toBe(`/api/generations/${GENERATION_ID}`)
    expect(result.ok && result.data.error).toEqual({
      stage: "generating_image",
      kind: "refused",
      outcomeUnknown: false,
      mayChargeAgain: true,
    })
    expect(JSON.stringify(result)).not.toContain("Raw provider text")
  })

  it("keeps result details: prompt, concept, warnings, settings, output", async () => {
    const { fetch } = queuedFetch(jsonResponse(200, completedView()))

    const result = await createApiClient(fetch).getGeneration(GENERATION_ID)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).toMatchObject({
      status: "completed",
      durationMs: 4300,
      prompt: "Final prompt",
      conceptSummary: "A pink editorial scene",
      warnings: ["Fixture output"],
      settings: { model: "fixture-image-model", size: "1024x1280" },
      output: { downloadUrl: generationDownloadUrl(GENERATION_ID) },
      request: {
        productAssetId: PRODUCT_ID,
        inspiration: { assetId: INSPIRATION_ID },
      },
    })
  })

  it("rejects output links that leave this generation's own routes", async () => {
    const external = completedView()
    const bad = {
      ...external,
      output: { ...external.output, url: "https://evil.example/x.png" },
    }
    const foreign = {
      ...external,
      output: { ...external.output, downloadUrl: "/api/generations/other/download" },
    }
    const { fetch } = queuedFetch(jsonResponse(200, bad), jsonResponse(200, foreign))
    const client = createApiClient(fetch)

    expect((await client.getGeneration(GENERATION_ID)).ok).toBe(false)
    expect(await client.getGeneration(GENERATION_ID)).toEqual({
      ok: false,
      error: { kind: "invalid_response", status: 200 },
    })
  })

  it("maps 404 to an http failure", async () => {
    const { fetch } = queuedFetch(errorResponse(404, "not_found"))

    const result = await createApiClient(fetch).getGeneration("missing")

    expect(result).toEqual({
      ok: false,
      error: { kind: "http", status: 404, code: "not_found", fields: [] },
    })
  })
})

describe("loadLatest", () => {
  it("maps latest and latestSuccessful", async () => {
    const latest = generationView({ status: "generating_image" })
    const success = completedView({ id: "older" })
    const fixedSuccess = {
      ...success,
      output: success.output && {
        ...success.output,
        downloadUrl: generationDownloadUrl("older"),
      },
    }
    const { fetch, calls } = queuedFetch(
      jsonResponse(200, { latest, latestSuccessful: fixedSuccess })
    )

    const result = await createApiClient(fetch).loadLatest()

    expect(calls[0]?.url).toBe("/api/generations/latest")
    expect(result.ok && result.data.latest?.status).toBe("generating_image")
    expect(result.ok && result.data.lastSuccess?.id).toBe("older")
  })

  it("accepts an empty history", async () => {
    const { fetch } = queuedFetch(
      jsonResponse(200, { latest: null, latestSuccessful: null })
    )

    expect(await createApiClient(fetch).loadLatest()).toEqual({
      ok: true,
      status: 200,
      data: { latest: null, lastSuccess: null },
    })
  })

  it("rejects a record whose download link is not its own", async () => {
    const view = completedView()
    const bad = {
      ...view,
      output: view.output && { ...view.output, downloadUrl: "/api/generations/x/download" },
    }
    const { fetch } = queuedFetch(
      jsonResponse(200, { latest: bad, latestSuccessful: bad })
    )

    expect(await createApiClient(fetch).loadLatest()).toEqual({
      ok: false,
      error: { kind: "invalid_response", status: 200 },
    })
  })
})

describe("submit", () => {
  it("POSTs JSON with the idempotency key header", async () => {
    const { fetch, calls } = queuedFetch(
      jsonResponse(202, { id: GENERATION_ID, status: "preparing_prompt" })
    )
    const body = {
      productAssetId: PRODUCT_ID,
      inspiration: { galleryId: "oval-mirror" },
      seller: {
        productName: "Rose Eau",
        creativeInstructions: "Pink",
        posterLanguage: "uz" as const,
      },
    }

    const result = await createApiClient(fetch).submit({
      key: "k".repeat(36),
      body,
    })

    expect(result).toEqual({
      ok: true,
      status: 202,
      data: { id: GENERATION_ID, status: "preparing_prompt" },
    })
    const init = calls[0]?.init
    expect(calls[0]?.url).toBe("/api/generations")
    expect(init?.method).toBe("POST")
    expect(init?.headers).toMatchObject({
      "Content-Type": "application/json",
      "Idempotency-Key": "k".repeat(36),
    })
    expect(JSON.parse(String(init?.body))).toEqual(body)
  })
})

describe("uploadAsset", () => {
  const file = new File([new Uint8Array([137, 80, 78, 71])], "perfume.png", {
    type: "image/png",
  })
  const asset = {
    id: PRODUCT_ID,
    role: "product",
    url: `/api/assets/${PRODUCT_ID}`,
    mimeType: "image/png",
    width: 360,
    height: 360,
    bytes: 4,
  }

  it("sends multipart role + file and keeps the local file name", async () => {
    const { fetch, calls } = queuedFetch(jsonResponse(201, asset))

    const result = await createApiClient(fetch).uploadAsset(file, "product")

    expect(calls[0]?.url).toBe("/api/assets")
    expect(calls[0]?.init?.method).toBe("POST")
    const form = calls[0]?.init?.body
    expect(form).toBeInstanceOf(FormData)
    if (!(form instanceof FormData)) return
    expect(form.get("role")).toBe("product")
    expect((form.get("file") as File).name).toBe("perfume.png")
    expect(result).toEqual({
      ok: true,
      status: 201,
      data: {
        id: PRODUCT_ID,
        url: `/api/assets/${PRODUCT_ID}`,
        name: "perfume.png",
        width: 360,
        height: 360,
        mimeType: "image/png",
        bytes: 4,
      },
    })
  })

  it("rejects an asset stored under another role", async () => {
    const { fetch } = queuedFetch(jsonResponse(201, asset))

    const result = await createApiClient(fetch).uploadAsset(file, "inspiration")

    expect(result).toEqual({
      ok: false,
      error: { kind: "invalid_response", status: 201 },
    })
  })

  it("passes server rejections through as http failures", async () => {
    const { fetch } = queuedFetch(errorResponse(413, "file_too_large"))

    const result = await createApiClient(fetch).uploadAsset(file, "product")

    expect(result).toEqual({
      ok: false,
      error: { kind: "http", status: 413, code: "file_too_large", fields: [] },
    })
  })
})

describe("toGeneration", () => {
  it("returns a plain record with no error when the view has none", () => {
    expect(toGeneration(generationView()).error).toBeNull()
  })
})
