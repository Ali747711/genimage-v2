import { useCallback, useEffect, useRef, useState } from "react"

import type { ImageFacts, ImageRejection } from "@/lib/image-file"

/**
 * Where a selected image is in its lifecycle. Only "local" is reachable until
 * the upload API is wired; the others exist so real states can be passed in
 * later without changing the components.
 */
export type UploadState = "local" | "uploading" | "uploaded" | "error"

/** A file chosen in this browser. Nothing has been sent to the server. */
export interface LocalImage {
  file: File
  previewUrl: string
  facts: ImageFacts | null
}

export interface UploadSelection {
  source: "upload"
  image: LocalImage
}

/** A curated gallery image (picker arrives in a later task). */
export interface GallerySelection {
  source: "gallery"
  id: string
}

/** Exactly one active inspiration: choosing either source replaces the other. */
export type InspirationSelection = UploadSelection | GallerySelection

/** What the upload UI needs, independent of any non-upload sources. */
export interface ImageSlotControls {
  upload: LocalImage | null
  error: ImageRejection | null
  selectUpload: (file: File, facts: ImageFacts | null) => void
  remove: () => void
  reject: (rejection: ImageRejection) => void
  dismissError: () => void
}

export interface ImageSlot<TExternal> extends ImageSlotControls {
  selection: UploadSelection | TExternal | null
  /** Replaces any upload with a non-upload source, e.g. a gallery pick. */
  selectExternal: (value: TExternal) => void
}

/**
 * One image role (product or inspiration) holding at most one selection.
 * Owns the preview object URL: it is created when a file is selected and
 * revoked when that file is replaced, removed, or the slot unmounts.
 */
export function useImageSlot<
  TExternal extends GallerySelection = never,
>(): ImageSlot<TExternal> {
  const [selection, setSelection] = useState<
    UploadSelection | TExternal | null
  >(null)
  const [error, setError] = useState<ImageRejection | null>(null)
  const mountedRef = useRef(false)

  const upload = selection?.source === "upload" ? selection.image : null
  const previewUrl = upload?.previewUrl ?? null

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Cleanup runs after the next selection commits (replace/remove) and on
  // unmount, so the old <img> is gone before its URL is revoked.
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const selectUpload = useCallback((file: File, facts: ImageFacts | null) => {
    // Async validation can settle after unmount; a URL created then would leak.
    if (!mountedRef.current) return
    const image = { file, facts, previewUrl: URL.createObjectURL(file) }
    setSelection({ source: "upload", image })
    setError(null)
  }, [])

  const selectExternal = useCallback((value: TExternal) => {
    setSelection(value)
    setError(null)
  }, [])

  const remove = useCallback(() => {
    setSelection(null)
    setError(null)
  }, [])

  const reject = useCallback((rejection: ImageRejection) => {
    setError(rejection)
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  return {
    selection,
    upload,
    error,
    selectUpload,
    selectExternal,
    remove,
    reject,
    dismissError,
  }
}
