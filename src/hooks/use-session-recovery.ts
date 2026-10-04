import { useEffect } from "react"

import {
  restoreUpload,
  type GallerySelection,
  type InspirationSelection,
  type UploadSelection,
} from "@/hooks/use-image-slot"
import type { StoredAsset } from "@/lib/generation/types"
import { findGalleryImage } from "@/lib/inspiration-gallery"
import type { PostBrief } from "@/lib/post-brief"
import type {
  SessionSnapshot,
  SessionStore,
  StoredInspiration,
} from "@/lib/session/session-store"

/** Only server-stored images can be recovered; local-only files cannot. */
function storedAsset(selection: UploadSelection | null): StoredAsset | null {
  return selection?.image.asset ?? null
}

function storedInspiration(
  selection: InspirationSelection | null
): StoredInspiration | null {
  if (!selection) return null
  if (selection.source === "gallery") return selection
  const asset = storedAsset(selection)
  return asset && { source: "upload", asset }
}

export function restoreProduct(
  snapshot: SessionSnapshot | null
): UploadSelection | null {
  return snapshot?.product ? restoreUpload(snapshot.product) : null
}

export function restoreInspiration(
  snapshot: SessionSnapshot | null
): InspirationSelection | null {
  const stored = snapshot?.inspiration
  if (!stored) return null
  if (stored.source === "upload") return restoreUpload(stored.asset)
  // A gallery ID this build no longer ships is dropped, not guessed.
  const pick: GallerySelection = { source: "gallery", id: stored.id }
  return findGalleryImage(stored.id) ? pick : null
}

interface RecoveryInputs {
  brief: PostBrief
  product: UploadSelection | null
  inspiration: InspirationSelection | null
}

/** Mirrors the form (text and server image references) into session storage. */
export function useSessionRecovery(
  store: SessionStore,
  { brief, product, inspiration }: RecoveryInputs
) {
  useEffect(() => {
    store.writeSnapshot({
      brief,
      product: storedAsset(product),
      inspiration: storedInspiration(inspiration),
    })
  }, [store, brief, product, inspiration])
}
