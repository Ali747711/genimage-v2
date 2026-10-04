import { describe, expect, it } from "vitest"

import { EMPTY_BRIEF } from "@/lib/post-brief"
import { memoryStorage, PRODUCT_ID } from "@/test/fixtures"

import {
  createSessionStore,
  PENDING_KEY,
  serializeSnapshot,
  SNAPSHOT_KEY,
  type SessionSnapshot,
  type StorageLike,
} from "./session-store"

const ASSET = {
  id: PRODUCT_ID,
  url: `/api/assets/${PRODUCT_ID}`,
  name: "perfume.png",
  width: 360,
  height: 360,
  mimeType: "image/png" as const,
  bytes: 52_000,
}

const SNAPSHOT: SessionSnapshot = {
  brief: {
    ...EMPTY_BRIEF,
    productName: "Rose Eau",
    offerDetails: "50 ml",
    exactText: "Yangi!",
    creativeInstructions: "Pink",
    posterLanguage: "ru",
  },
  product: ASSET,
  inspiration: { source: "gallery", id: "oval-mirror" },
}

const SUBMISSION = {
  key: "c0ffee00-1234-4abc-9def-0123456789ab",
  body: {
    productAssetId: PRODUCT_ID,
    inspiration: { assetId: "inspo-1" },
    seller: {
      productName: "Rose Eau",
      exactText: "Yangi!",
      creativeInstructions: "Pink",
      posterLanguage: "uz" as const,
    },
  },
}

describe("session snapshot", () => {
  it("round-trips the form, asset references and request id", () => {
    const storage = memoryStorage()
    const store = createSessionStore(storage)

    store.writeSnapshot(SNAPSHOT)

    expect(store.readSnapshot()).toEqual(SNAPSHOT)
  })

  it("round-trips an uploaded inspiration", () => {
    const store = createSessionStore(memoryStorage())
    const snapshot = {
      ...SNAPSHOT,
      inspiration: { source: "upload" as const, asset: { ...ASSET, id: "inspo-1" } },
    }

    store.writeSnapshot(snapshot)

    expect(store.readSnapshot()).toEqual(snapshot)
  })

  it("writes only whitelisted plain fields: no bytes, object URLs or extras", () => {
    const leaky = {
      ...SNAPSHOT,
      product: {
        ...ASSET,
        previewUrl: "blob:http://127.0.0.1:5173/abc",
        file: "data:image/png;base64,AAAA",
        token: "sk-secret",
      },
    } as SessionSnapshot

    const json = serializeSnapshot(leaky)

    expect(json).not.toMatch(/blob:|data:|sk-|token|previewUrl|file"/)
    expect(Object.keys(JSON.parse(json).product).sort()).toEqual(
      ["bytes", "height", "id", "mimeType", "name", "url", "width"]
    )
  })

  it("discards malformed or unexpected stored data", () => {
    const storage = memoryStorage()
    const store = createSessionStore(storage)

    storage.setItem(SNAPSHOT_KEY, "{not json")
    expect(store.readSnapshot()).toBeNull()
    expect(storage.data.has(SNAPSHOT_KEY)).toBe(false)

    storage.setItem(
      SNAPSHOT_KEY,
      JSON.stringify({
        version: 1,
        brief: SNAPSHOT.brief,
        product: { ...ASSET, url: "https://evil.example/x.png" },
        inspiration: null,
        generationId: null,
      })
    )
    expect(store.readSnapshot()).toBeNull()

    storage.setItem(SNAPSHOT_KEY, JSON.stringify({ version: 2 }))
    expect(store.readSnapshot()).toBeNull()
  })

  it("reads an older snapshot that still has generationId, without it", () => {
    const storage = memoryStorage()
    storage.setItem(
      SNAPSHOT_KEY,
      JSON.stringify({
        version: 1,
        ...SNAPSHOT,
        generationId: "5d3c9a52-6f0e-4d39-9b7e-1f1c2b3a4d5e",
      })
    )

    const restored = createSessionStore(storage).readSnapshot()

    expect(restored).toEqual(SNAPSHOT)
    expect(restored).not.toHaveProperty("generationId")
  })

  it("no longer writes a request id", () => {
    expect(JSON.parse(serializeSnapshot(SNAPSHOT))).not.toHaveProperty(
      "generationId"
    )
  })

  it("returns null when nothing is stored", () => {
    expect(createSessionStore(memoryStorage()).readSnapshot()).toBeNull()
  })
})

describe("pending submission", () => {
  it("saves, reads and clears the same key and body", () => {
    const storage = memoryStorage()
    const store = createSessionStore(storage)

    store.savePending(SUBMISSION)
    expect(store.readPending()).toEqual(SUBMISSION)

    store.clearPending()
    expect(store.readPending()).toBeNull()
    expect(storage.data.has(PENDING_KEY)).toBe(false)
  })

  it("rejects a stored key the backend would refuse", () => {
    const storage = memoryStorage()
    storage.setItem(
      PENDING_KEY,
      JSON.stringify({ version: 1, key: "short", body: SUBMISSION.body })
    )

    expect(createSessionStore(storage).readPending()).toBeNull()
  })

  it("rejects an ambiguous inspiration reference", () => {
    const storage = memoryStorage()
    storage.setItem(
      PENDING_KEY,
      JSON.stringify({
        version: 1,
        key: SUBMISSION.key,
        body: {
          ...SUBMISSION.body,
          inspiration: { assetId: "a", galleryId: "b" },
        },
      })
    )

    expect(createSessionStore(storage).readPending()).toBeNull()
  })

  it("keeps a gallery inspiration and optional details", () => {
    const store = createSessionStore(memoryStorage())
    const submission = {
      ...SUBMISSION,
      body: {
        ...SUBMISSION.body,
        inspiration: { galleryId: "oval-mirror" },
        seller: { ...SUBMISSION.body.seller, productDetails: "50 ml" },
      },
    }

    store.savePending(submission)

    expect(store.readPending()).toEqual(submission)
  })
})

describe("unavailable storage", () => {
  const throwing: StorageLike = {
    getItem: () => {
      throw new DOMException("blocked", "SecurityError")
    },
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError")
    },
    removeItem: () => {
      throw new DOMException("blocked", "SecurityError")
    },
  }

  it("never throws and reports nothing stored", () => {
    for (const storage of [throwing, null]) {
      const store = createSessionStore(storage)
      expect(() => store.writeSnapshot(SNAPSHOT)).not.toThrow()
      expect(() => store.savePending(SUBMISSION)).not.toThrow()
      expect(() => store.clearPending()).not.toThrow()
      expect(store.readSnapshot()).toBeNull()
      expect(store.readPending()).toBeNull()
    }
  })
})
