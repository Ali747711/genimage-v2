import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { FOCUS_IDS } from "@/components/create-post/focus-ids"

/** The three collapsible groups of the left input panel. */
export type PanelSection = "product" | "inspiration" | "details"

/** Image roles whose native file picker the composer can open. */
export type PickerRole = "product" | "inspiration"

type OpenSections = Readonly<Record<PanelSection, boolean>>

interface PanelStateValue {
  open: OpenSections
  setOpen: (section: PanelSection, open: boolean) => void
  /** Opens a section (no-op when open or null) so a field inside can take focus. */
  reveal: (section: PanelSection | null) => void
  galleryOpen: boolean
  setGalleryOpen: (open: boolean) => void
  /** A mounted dropzone lends its file picker; returns the unregister. */
  registerPicker: (role: PickerRole, open: () => void) => () => void
  /** Reveals the role's section and opens its native file picker. */
  openPicker: (role: PickerRole) => void
}

const ALL_OPEN: OpenSections = {
  product: true,
  inspiration: true,
  details: true,
}

const SECTION_BY_FOCUS_ID: Readonly<Record<string, PanelSection>> = {
  [FOCUS_IDS.productDrop]: "product",
  [FOCUS_IDS.productReplace]: "product",
  [FOCUS_IDS.inspirationDrop]: "inspiration",
  [FOCUS_IDS.inspirationReplace]: "inspiration",
  [FOCUS_IDS.inspirationChange]: "inspiration",
  [FOCUS_IDS.field("productName")]: "details",
  [FOCUS_IDS.field("offerDetails")]: "details",
  [FOCUS_IDS.field("exactText")]: "details",
}

/**
 * Which panel section holds a focus target, so it can be opened before the
 * focus call. The composer's own textarea and the result heading live in the
 * main column and need no section.
 */
export function sectionForFocusId(id: string): PanelSection | null {
  return SECTION_BY_FOCUS_ID[id] ?? null
}

const PanelStateContext = createContext<PanelStateValue | null>(null)

/**
 * Presentation state of the Create post page: which input sections are
 * open, whether the gallery picker is shown, and the file pickers the
 * composer's "+" can open. Nothing here touches generation or uploads.
 */
export function PanelStateProvider({ children }: { children: ReactNode }) {
  const [open, setOpenState] = useState<OpenSections>(ALL_OPEN)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const pickersRef = useRef<Partial<Record<PickerRole, () => void>>>({})

  const setOpen = useCallback((section: PanelSection, next: boolean) => {
    setOpenState((current) =>
      current[section] === next ? current : { ...current, [section]: next }
    )
  }, [])

  const reveal = useCallback(
    (section: PanelSection | null) => {
      if (section) setOpen(section, true)
    },
    [setOpen]
  )

  const registerPicker = useCallback(
    (role: PickerRole, openFilePicker: () => void) => {
      pickersRef.current = { ...pickersRef.current, [role]: openFilePicker }
      return () => {
        if (pickersRef.current[role] !== openFilePicker) return
        const rest = { ...pickersRef.current }
        delete rest[role]
        pickersRef.current = rest
      }
    },
    []
  )

  const openPicker = useCallback(
    (role: PickerRole) => {
      reveal(role)
      // Same user gesture as the click: the native dialog is allowed to open.
      pickersRef.current[role]?.()
    },
    [reveal]
  )

  const value = useMemo<PanelStateValue>(
    () => ({
      open,
      setOpen,
      reveal,
      galleryOpen,
      setGalleryOpen,
      registerPicker,
      openPicker,
    }),
    [open, setOpen, reveal, galleryOpen, registerPicker, openPicker]
  )

  return (
    <PanelStateContext.Provider value={value}>
      {children}
    </PanelStateContext.Provider>
  )
}

export function usePanelState(): PanelStateValue {
  const context = useContext(PanelStateContext)
  if (!context) {
    throw new Error("usePanelState must be used inside PanelStateProvider")
  }
  return context
}
