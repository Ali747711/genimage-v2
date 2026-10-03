import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { useBriefForm, type BriefForm } from "@/hooks/use-brief-form"
import {
  useGeneration,
  type GenerationController,
} from "@/hooks/use-generation"
import {
  useImageSlot,
  type GallerySelection,
  type ImageSlot,
} from "@/hooks/use-image-slot"
// The single place that chooses the generation backend. T4 swaps this import
// for the API client; there is deliberately no fallback between the two.
import { fixtureClient as generationClient } from "@/lib/generation/fixture-client"
import type { BriefTextField } from "@/lib/post-brief"

/** Element IDs the form focuses programmatically. */
export const FOCUS_IDS = {
  productDrop: "product-image-drop",
  inspirationDrop: "inspiration-image-drop",
  inspirationChange: "inspiration-gallery-change",
  resultHeading: "result-heading",
  field: (field: BriefTextField) => `brief-${field}`,
} as const

interface CreatePostContextValue {
  product: ImageSlot<never>
  inspiration: ImageSlot<GallerySelection>
  brief: BriefForm
  generation: GenerationController
  /** True after the first Generate attempt; reveals "required" errors. */
  submitAttempted: boolean
  submit: () => void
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

/**
 * Create-post state lifted above the page switch, so moving between Create
 * post and Inspiration keeps images, text and the current result. All state
 * is plain data (Files aside) to keep later session persistence simple.
 */
export function CreatePostProvider({ children }: { children: ReactNode }) {
  const product = useImageSlot()
  const inspiration = useImageSlot<GallerySelection>()
  const brief = useBriefForm()
  const generation = useGeneration(generationClient)
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const focusRequestRef = useRef<string | null>(null)

  const submit = () => {
    if (generation.isActive || generation.readiness === "not_configured") return
    setSubmitAttempted(true)
    const invalidFields = brief.validateAll()
    const firstInvalid = !product.upload
      ? FOCUS_IDS.productDrop
      : !inspiration.selection
        ? FOCUS_IDS.inspirationDrop
        : invalidFields[0] && FOCUS_IDS.field(invalidFields[0])
    if (firstInvalid) return focusSoon(firstInvalid)
    if (!product.upload || !inspiration.selection) return

    const started = generation.start({
      product: product.upload,
      inspiration: inspiration.selection,
      brief: brief.values,
    })
    // Moves keyboard and screen-reader users to the progress, and scrolls it
    // into view on stacked mobile layouts.
    if (started) focusSoon(FOCUS_IDS.resultHeading, { reveal: true })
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
    submitAttempted,
    submit,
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
