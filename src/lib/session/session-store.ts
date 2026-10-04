import { z } from "zod/mini"

import { sellerInputSchema } from "@/lib/api/schemas"
import type {
  GenerationRequestBody,
  StoredAsset,
  Submission,
} from "@/lib/generation/types"
import type { PostBrief } from "@/lib/post-brief"

/**
 * Reload recovery in `sessionStorage` (PRD §9.2): form text, server asset
 * references and an unconfirmed submission. The current request is found
 * again via `/api/generations/latest`, so its ID is not stored. Only
 * whitelisted plain fields are written — never file bytes, object URLs or
 * credentials — and everything read back is validated, then discarded if
 * it does not match.
 */

export const SNAPSHOT_KEY = "genimage.v2.form"
export const PENDING_KEY = "genimage.v2.pendingSubmission"
const VERSION = 1

/** The subset of the Web Storage API this module uses. */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export type StoredInspiration =
  { source: "upload"; asset: StoredAsset } | { source: "gallery"; id: string }

export interface SessionSnapshot {
  brief: PostBrief
  product: StoredAsset | null
  inspiration: StoredInspiration | null
}

export interface SessionStore {
  readSnapshot(): SessionSnapshot | null
  writeSnapshot(snapshot: SessionSnapshot): void
  readPending(): Submission | null
  savePending(submission: Submission): void
  clearPending(): void
}

const nonEmptyString = z.string().check(z.minLength(1))

const storedAssetSchema = z.object({
  id: nonEmptyString,
  url: z.string().check(z.startsWith("/api/assets/")),
  name: z.string(),
  width: z.int().check(z.positive()),
  height: z.int().check(z.positive()),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  bytes: z.int().check(z.nonnegative()),
})

const briefSchema = z.object({
  productName: z.string(),
  offerDetails: z.string(),
  exactText: z.string(),
  creativeInstructions: z.string(),
  posterLanguage: z.enum(["uz", "ru"]),
})

const snapshotSchema = z.object({
  version: z.literal(VERSION),
  brief: briefSchema,
  product: z.nullable(storedAssetSchema),
  inspiration: z.nullable(
    z.discriminatedUnion("source", [
      z.object({ source: z.literal("upload"), asset: storedAssetSchema }),
      z.object({ source: z.literal("gallery"), id: nonEmptyString }),
    ])
  ),
  // Older snapshots also carried `generationId`; unknown keys are stripped.
})

const pendingSchema = z.object({
  version: z.literal(VERSION),
  // Same rule as the backend's Idempotency-Key check.
  key: z.string().check(z.regex(/^[A-Za-z0-9_-]{16,128}$/)),
  body: z.object({
    productAssetId: nonEmptyString,
    inspiration: z.union([
      z.strictObject({ assetId: nonEmptyString }),
      z.strictObject({ galleryId: nonEmptyString }),
    ]),
    seller: sellerInputSchema,
  }),
})

function pickAsset(asset: StoredAsset): StoredAsset {
  const { id, url, name, width, height, mimeType, bytes } = asset
  return { id, url, name, width, height, mimeType, bytes }
}

function pickBrief(brief: PostBrief): PostBrief {
  const { productName, offerDetails, exactText, creativeInstructions } = brief
  return {
    productName,
    offerDetails,
    exactText,
    creativeInstructions,
    posterLanguage: brief.posterLanguage,
  }
}

function pickInspiration(
  inspiration: StoredInspiration
): StoredInspiration {
  return inspiration.source === "gallery"
    ? { source: "gallery", id: inspiration.id }
    : { source: "upload", asset: pickAsset(inspiration.asset) }
}

function pickBody(body: GenerationRequestBody): GenerationRequestBody {
  const { seller, inspiration } = body
  return {
    productAssetId: body.productAssetId,
    inspiration:
      "galleryId" in inspiration
        ? { galleryId: inspiration.galleryId }
        : { assetId: inspiration.assetId },
    seller: {
      productName: seller.productName,
      ...(seller.productDetails !== undefined && {
        productDetails: seller.productDetails,
      }),
      ...(seller.exactText !== undefined && { exactText: seller.exactText }),
      creativeInstructions: seller.creativeInstructions,
      posterLanguage: seller.posterLanguage,
    },
  }
}

/** Serialized form written to storage; exported for tests. */
export function serializeSnapshot(snapshot: SessionSnapshot): string {
  return JSON.stringify({
    version: VERSION,
    brief: pickBrief(snapshot.brief),
    product: snapshot.product && pickAsset(snapshot.product),
    inspiration: snapshot.inspiration && pickInspiration(snapshot.inspiration),
  })
}

/**
 * Persistence is best effort: storage can be disabled, full or blocked
 * (private windows, policies). The app keeps working in memory, so storage
 * errors are answered with "nothing stored" rather than surfaced.
 */
export function createSessionStore(storage: StorageLike | null): SessionStore {
  const read = <T>(key: string, schema: z.ZodMiniType<T>): T | null => {
    try {
      const raw = storage?.getItem(key)
      if (!raw) return null
      const parsed = schema.safeParse(JSON.parse(raw))
      if (parsed.success) return parsed.data
    } catch {
      // Unreadable storage or invalid JSON: fall through and discard it.
    }
    remove(key)
    return null
  }

  const write = (key: string, value: string) => {
    try {
      storage?.setItem(key, value)
    } catch {
      // Quota or policy refusal: recovery after reload is lost, nothing else.
    }
  }

  function remove(key: string) {
    try {
      storage?.removeItem(key)
    } catch {
      // Same best-effort rule as writes.
    }
  }

  return {
    readSnapshot() {
      const data = read(SNAPSHOT_KEY, snapshotSchema)
      return (
        data && {
          brief: data.brief,
          product: data.product,
          inspiration: data.inspiration,
        }
      )
    },
    writeSnapshot(snapshot) {
      write(SNAPSHOT_KEY, serializeSnapshot(snapshot))
    },
    readPending() {
      const data = read(PENDING_KEY, pendingSchema)
      return data && { key: data.key, body: pickBody(data.body) }
    },
    savePending(submission) {
      write(
        PENDING_KEY,
        JSON.stringify({
          version: VERSION,
          key: submission.key,
          body: pickBody(submission.body),
        })
      )
    },
    clearPending() {
      remove(PENDING_KEY)
    },
  }
}
