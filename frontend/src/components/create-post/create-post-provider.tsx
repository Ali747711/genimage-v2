import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { FOCUS_IDS } from "@/components/create-post/focus-ids"
import {
  sectionForFocusId,
  usePanelState,
} from "@/components/create-post/panel-state"
import { useBriefForm, type BriefForm } from "@/hooks/use-brief-form"
import {
  useGeneration,
  type GenerationController,
} from "@/hooks/use-generation"
import {
  useImageSlot,
  type GallerySelection,
  type ImageSlot,
  type InspirationSelection,
} from "@/hooks/use-image-slot"
import {
  restoreInspiration,
  restoreProduct,
  useSessionRecovery,
} from "@/hooks/use-session-recovery"
// The single place that chooses the generation backend: the local API. A
// failed request surfaces as a failure state; there is no fixture fallback.
import { apiClient } from "@/lib/api/client"
import type { InspirationRef } from "@/lib/generation/types"
import { browserSession } from "@/lib/session/browser-session"

export { FOCUS_IDS }

interface CreatePostContextValue {
  product: ImageSlot<never>
  inspiration: ImageSlot<GallerySelection>
  brief: BriefForm
  generation: GenerationController
  /** An image is still uploading; Generate waits for it. */
  isUploading: boolean
  /** Generate / Generate another / Try again may be pressed now. */
  canSubmit: boolean
  /** True after the first Generate attempt; reveals "required" errors. */
  submitAttempted: boolean
  submit: () => void
  /** Resends an unconfirmed submission (same key and body). */
  retrySend: () => void
  /** Commits a gallery pick, replacing any upload (exactly one inspiration). */
  chooseGalleryInspiration: (id: string) => void
  /** Asks the next Create post mount to focus an element (after navigation). */
  requestFocus: (id: string) => void
  takeFocusRequest: () => string | null
}

const CreatePostContext = createContext<CreatePostContextValue | null>(null)

/**
 * Focuses an element after React commits, so error text referenced by
 * aria-describedby exists when the screen reader announces it. `reveal`
 * scrolls the element to the top instead of the minimum, so on stacked
 * phone layouts the content after a heading (the progress) is in view.
 */
function focusSoon(id: string, { reveal = false } = {}) {
  window.requestAnimationFrame(() => {
    const element = document.getElementById(id)
    if (!element) return
    element.focus({ preventScroll: reveal })
    if (reveal) element.scrollIntoView({ block: "start" })
  })
}

/** The server reference for the chosen inspiration, once it is usable. */
function inspirationRef(
  selection: InspirationSelection | null
): InspirationRef | null {
  if (selection?.source === "gallery") return { galleryId: selection.id }
  const assetId = selection?.image.asset?.id
  return assetId ? { assetId } : null
}

/**
 * Create-post state lifted above the page switch, so moving between Create
 * post and Inspiration keeps images, text and the current result. The form
 * is mirrored to session storage; the current request is found again via
 * `/api/generations/latest` after a reload.
 */
export function CreatePostProvider({ children }: { children: ReactNode }) {
  // Read once: the hooks below use these values on their first render only.
  const [restored] = useState(() => {
    const snapshot = browserSession.readSnapshot()
    return {
      brief: snapshot?.brief,
      product: restoreProduct(snapshot),
      inspiration: restoreInspiration(snapshot),
    }
  })
  const product = useImageSlot<never>(
    "product",
    apiClient.uploadAsset,
    restored.product
  )
  const inspiration = useImageSlot<GallerySelection>(
    "inspiration",
    apiClient.uploadAsset,
    restored.inspiration
  )
  const brief = useBriefForm(restored.brief)
  const generation = useGeneration(apiClient, browserSession)
  const panel = usePanelState()
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const focusRequestRef = useRef<string | null>(null)

  useSessionRecovery(browserSession, {
    brief: brief.values,
    product: product.settled,
    inspiration: inspiration.settled,
  })

  const isUploading = product.isUploading || inspiration.isUploading
  const canSubmit = generation.canGenerate && !isUploading

  const submit = () => {
    if (!canSubmit) return
    setSubmitAttempted(true)
    const invalidFields = brief.validateAll()
    const productAssetId = product.upload?.asset?.id
    const inspirationInput = inspirationRef(inspiration.selection)
    const firstInvalid = !productAssetId
      ? FOCUS_IDS.productDrop
      : !inspirationInput
        ? FOCUS_IDS.inspirationDrop
        : invalidFields[0] && FOCUS_IDS.field(invalidFields[0])
    if (firstInvalid) {
      // A collapsed panel section is opened first (T6), so the field exists
      // and is visible when the focus call runs on the next frame.
      panel.reveal(sectionForFocusId(firstInvalid))
      return focusSoon(firstInvalid)
    }
    if (!productAssetId || !inspirationInput) return

    const started = generation.start({
      productAssetId,
      inspiration: inspirationInput,
      brief: brief.values,
    })
    // Moves keyboard and screen-reader users to the progress, and scrolls it
    // into view on stacked mobile layouts.
    if (started) focusSoon(FOCUS_IDS.resultHeading, { reveal: true })
  }

  const retrySend = () => {
    if (generation.retrySend()) {
      focusSoon(FOCUS_IDS.resultHeading, { reveal: true })
    }
  }

  const { selectExternal } = inspiration
  const chooseGalleryInspiration = useCallback(
    (id: string) => selectExternal({ source: "gallery", id }),
    [selectExternal]
  )

  const requestFocus = useCallback((id: string) => {
    focusRequestRef.current = id
  }, [])

  const takeFocusRequest = useCallback(() => {
    const id = focusRequestRef.current
    focusRequestRef.current = null
    return id
  }, [])

  const value: CreatePostContextValue = {
    product,
    inspiration,
    brief,
    generation,
    isUploading,
    canSubmit,
    submitAttempted,
    submit,
    retrySend,
    chooseGalleryInspiration,
    requestFocus,
    takeFocusRequest,
  }

  return (
    <CreatePostContext.Provider value={value}>
      {children}
    </CreatePostContext.Provider>
  )
}

export function useCreatePost(): CreatePostContextValue {
  const context = useContext(CreatePostContext)
  if (!context) {
    throw new Error("useCreatePost must be used inside CreatePostProvider")
  }
  return context
}
