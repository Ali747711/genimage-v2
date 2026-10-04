import { useCallback, useEffect, useRef, useState } from "react"

import type { ApiResult } from "@/lib/api/http"
import { toUploadRejection } from "@/lib/api/upload-errors"
import type {
  GenerationClient,
  StoredAsset,
  UploadRole,
} from "@/lib/generation/types"
import type { ImageFacts, ImageRejection } from "@/lib/image-file"

/** A selected file is shown at once and usable once the server stored it. */
export type UploadState = "uploading" | "uploaded"

export interface SlotImage {
  name: string
  bytes: number
  facts: ImageFacts | null
  /** A `blob:` URL owned by the slot, or `/api/assets/<id>` when restored. */
  previewUrl: string
  /** Set once `POST /api/assets` stored the file. */
  asset: StoredAsset | null
}

export interface UploadSelection {
  source: "upload"
  image: SlotImage
}

/** A curated gallery image; the server resolves it, so nothing is uploaded. */
export interface GallerySelection {
  source: "gallery"
  id: string
}

/** Exactly one active inspiration: choosing either source replaces the other. */
export type InspirationSelection = UploadSelection | GallerySelection

/** What the upload UI needs, independent of any non-upload sources. */
export interface ImageSlotControls {
  upload: SlotImage | null
  uploadState: UploadState | null
  error: ImageRejection | null
  selectUpload: (file: File, facts: ImageFacts | null) => void
  remove: () => void
  reject: (rejection: ImageRejection) => void
  dismissError: () => void
}

type Selection<TExternal> = UploadSelection | TExternal | null

export interface ImageSlot<TExternal> extends ImageSlotControls {
  selection: Selection<TExternal>
  /** Replaces any upload with a non-upload source, e.g. a gallery pick. */
  selectExternal: (value: TExternal) => void
  /** The latest selection the server can use (for reload recovery). */
  settled: Selection<TExternal>
  isUploading: boolean
}

interface SlotState<TExternal> {
  current: Selection<TExternal>
  /** The last usable selection, restored if the current upload fails. */
  fallback: Selection<TExternal>
}

const FORMAT_BY_MIME = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
} as const

/** An image the server already stores, previewed from its server URL. */
export function restoreUpload(asset: StoredAsset): UploadSelection {
  return {
    source: "upload",
    image: {
      name: asset.name,
      bytes: asset.bytes,
      facts: {
        format: FORMAT_BY_MIME[asset.mimeType],
        width: asset.width,
        height: asset.height,
      },
      previewUrl: asset.url,
      asset,
    },
  }
}

function isUsable<TExternal extends GallerySelection>(
  selection: Selection<TExternal>
): boolean {
  if (selection === null) return false
  return selection.source !== "upload" || selection.image.asset !== null
}

function ownedUrl<TExternal extends GallerySelection>(
  selection: Selection<TExternal>
): string | null {
  if (selection?.source !== "upload") return null
  const { previewUrl } = selection.image
  return previewUrl.startsWith("blob:") ? previewUrl : null
}

function settleUpload<TExternal extends GallerySelection>(
  state: SlotState<TExternal>,
  image: SlotImage,
  result: ApiResult<StoredAsset>
): SlotState<TExternal> {
  const { current } = state
  if (current?.source !== "upload" || current.image !== image) return state
  return result.ok
    ? {
        current: { source: "upload", image: { ...image, asset: result.data } },
        fallback: null,
      }
    : // A rejected file never replaces the previous valid image.
      { current: state.fallback, fallback: null }
}

/**
 * Object URLs stay alive while shown or kept for rollback, and are revoked
 * after the commit that drops them (the old <img> is gone by then) and on
 * unmount.
 */
function usePreviewUrls<TExternal extends GallerySelection>(
  state: SlotState<TExternal>
) {
  const ownedRef = useRef<readonly string[]>([])

  useEffect(() => {
    const live = [ownedUrl(state.current), ownedUrl(state.fallback)].filter(
      (url): url is string => url !== null
    )
    ownedRef.current
      .filter((url) => !live.includes(url))
      .forEach((url) => URL.revokeObjectURL(url))
    ownedRef.current = live
  }, [state])

  useEffect(
    () => () => {
      ownedRef.current.forEach((url) => URL.revokeObjectURL(url))
      ownedRef.current = []
    },
    []
  )
}

/**
 * One image role (product or inspiration) holding at most one selection.
 * Choosing a file previews it locally and uploads it to `POST /api/assets`
 * with this role; a server rejection restores the previous usable image.
 * Selecting, replacing or removing never creates a generation.
 */
export function useImageSlot<TExternal extends GallerySelection = never>(
  role: UploadRole,
  uploadAsset: GenerationClient["uploadAsset"],
  initial: Selection<TExternal> = null
): ImageSlot<TExternal> {
  const [state, setState] = useState<SlotState<TExternal>>(() => ({
    current: initial,
    fallback: null,
  }))
  const [error, setError] = useState<ImageRejection | null>(null)
  const mountedRef = useRef(false)
  const uploadRef = useRef<AbortController | null>(null)
  usePreviewUrls(state)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      uploadRef.current?.abort()
    }
  }, [])

  const cancelUpload = useCallback(() => {
    uploadRef.current?.abort()
    uploadRef.current = null
  }, [])

  const selectUpload = useCallback(
    (file: File, facts: ImageFacts | null) => {
      // Async validation can settle after unmount; a URL created then would leak.
      if (!mountedRef.current) return
      cancelUpload()
      const controller = new AbortController()
      uploadRef.current = controller
      const image: SlotImage = {
        name: file.name,
        bytes: file.size,
        facts,
        previewUrl: URL.createObjectURL(file),
        asset: null,
      }
      setState((current) => ({
        current: { source: "upload", image },
        fallback: isUsable(current.current)
          ? current.current
          : current.fallback,
      }))
      setError(null)

      void uploadAsset(file, role, controller.signal)
        .catch(
          // The client returns typed failures; a rejection is still treated
          // as "no answer" so the slot never stays stuck in "uploading".
          (): ApiResult<StoredAsset> => ({
            ok: false,
            error: { kind: "unreachable" },
          })
        )
        .then((result) => {
          if (controller.signal.aborted) return
          uploadRef.current = null
          setState((current) => settleUpload(current, image, result))
          if (!result.ok) setError(toUploadRejection(result.error, file))
        })
    },
    [cancelUpload, role, uploadAsset]
  )

  const selectExternal = useCallback(
    (value: TExternal) => {
      cancelUpload()
      setState({ current: value, fallback: null })
      setError(null)
    },
    [cancelUpload]
  )

  const remove = useCallback(() => {
    cancelUpload()
    setState({ current: null, fallback: null })
    setError(null)
  }, [cancelUpload])

  const reject = useCallback((rejection: ImageRejection) => {
    setError(rejection)
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  const { current } = state
  const upload = current?.source === "upload" ? current.image : null
  const uploadState: UploadState | null = upload
    ? upload.asset
      ? "uploaded"
      : "uploading"
    : null

  return {
    selection: current,
    settled: isUsable(current) ? current : state.fallback,
    upload,
    uploadState,
    isUploading: uploadState === "uploading",
    error,
    selectUpload,
    selectExternal,
    remove,
    reject,
    dismissError,
  }
}
