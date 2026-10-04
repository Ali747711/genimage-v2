import { useCallback, useEffect, useRef, type ReactNode } from "react"
import { ImageUpload01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { flushSync } from "react-dom"
import { useDropzone, type FileRejection } from "react-dropzone"

import {
  ImageError,
  SelectedImage,
} from "@/components/create-post/image-attachments"
import {
  usePanelState,
  type PickerRole,
} from "@/components/create-post/panel-state"
import { useLocale } from "@/components/locale-provider"
import type { ImageSlotControls } from "@/hooks/use-image-slot"
import type { Messages } from "@/lib/i18n"
import {
  ACCEPTED_IMAGE_TYPES,
  IMAGE_LIMITS,
  peekImageFacts,
  toImageRejection,
  validateImageFile,
} from "@/lib/image-file"
import { cn } from "@/lib/utils"

type DragState = "accept" | "reject" | undefined

/** Controls handed to a non-upload selection (e.g. a gallery pick). */
export interface ExternalSelectionControls {
  /** Opens the file picker; a chosen file replaces the external selection. */
  openFilePicker: () => void
  /** Clears the selection and returns focus to the drop area. */
  remove: () => void
}

function useSlotDropzone(
  slot: ImageSlotControls,
  reservedBytes: number,
  hasSelection: boolean
) {
  const { upload, selectUpload, remove, reject, dismissError } = slot
  const replaceRef = useRef<HTMLButtonElement>(null)

  const validator = useCallback(
    (file: File) => validateImageFile(file, reservedBytes),
    [reservedBytes]
  )

  const dropzone = useDropzone({
    accept: ACCEPTED_IMAGE_TYPES,
    maxSize: IMAGE_LIMITS.maxFileBytes,
    multiple: false,
    // With an image shown, Replace opens the picker; the card stays a drop
    // target but is not itself a button, because it contains buttons.
    noClick: hasSelection,
    noKeyboard: hasSelection,
    validator,
    onDrop: (accepted: File[], rejections: FileRejection[]) => {
      const rejection = toImageRejection(accepted, rejections)
      if (rejection) return reject(rejection)
      const [file] = accepted
      if (!file) return
      // Focus may be on the drop area or on a button inside the selection
      // that is about to unmount; either way, land on Replace afterwards.
      const hadFocus =
        dropzone.rootRef.current?.contains(document.activeElement) ?? false
      flushSync(() => selectUpload(file, peekImageFacts(file)))
      if (hadFocus) replaceRef.current?.focus()
    },
    onError: () =>
      reject({ code: "unknown", fileName: null, fileSize: null, fileCount: 0 }),
  })

  const handleRemove = () => {
    flushSync(remove)
    dropzone.rootRef.current?.focus()
  }

  const handleDismiss = () => {
    dismissError()
    const selector = upload ? replaceRef.current : dropzone.rootRef.current
    selector?.focus()
  }

  // With a validator, react-dropzone reports isDragUnknown (never accept)
  // until drop, so any non-rejected drag counts as a potential accept.
  const dragState: DragState = dropzone.isDragReject
    ? "reject"
    : dropzone.isDragActive
      ? "accept"
      : undefined

  return { ...dropzone, dragState, replaceRef, handleRemove, handleDismiss }
}

function promptText(
  copy: Messages["upload"],
  dragState: DragState,
  isProcessing: boolean
): string {
  if (dragState === "accept") return copy.dropAccept
  if (dragState === "reject") return copy.dropReject
  return isProcessing ? copy.checking : copy.dragHint
}

interface DropPromptProps {
  chooseLabel: string
  labelId: string
  hintId: string
  message: string
  requirements: string
}

function DropPrompt({
  chooseLabel,
  labelId,
  hintId,
  message,
  requirements,
}: DropPromptProps) {
  return (
    <>
      <span
        aria-hidden
        className="flex size-9 items-center justify-center rounded-md border bg-background text-muted-foreground group-data-[drag=accept]/drop:text-foreground"
      >
        <HugeiconsIcon icon={ImageUpload01Icon} strokeWidth={2} />
      </span>
      <span className="flex flex-col gap-0.5">
        <span id={labelId} className="text-xs font-medium">
          {chooseLabel}
        </span>
        <span className="text-xs text-muted-foreground">{message}</span>
      </span>
      <span
        id={hintId}
        className="text-[0.625rem] text-muted-foreground tabular-nums"
      >
        {requirements}
      </span>
    </>
  )
}

interface ImageDropzoneProps {
  /** Prefix for element ids; must be unique on the page. */
  id: string
  chooseLabel: string
  previewAlt: (fileName: string) => string
  slot: ImageSlotControls
  /** Bytes already used by the other image role, for the combined limit. */
  reservedBytes: number
  /**
   * Lends this dropzone's native file picker to the composer's "+" menu.
   * Only the Create post panel passes it; the Inspiration page does not.
   */
  pickerRole?: PickerRole
  /** Shown after a Generate attempt when nothing is selected. */
  requiredError?: string | null
  /**
   * A selected non-upload source (gallery pick). Rendered in place of the
   * drop prompt; dropping or choosing a file still replaces it.
   */
  external?: ((controls: ExternalSelectionControls) => ReactNode) | null
}

/**
 * File selection for one image role. Drag-and-drop, click, Enter/Space and
 * paste all go through react-dropzone and the same validation. The slot then
 * uploads the file (its Attachment shows uploading → uploaded); a server
 * rejection keeps the previous image and explains why.
 */
export function ImageDropzone({
  id,
  chooseLabel,
  previewAlt,
  slot,
  reservedBytes,
  pickerRole,
  requiredError = null,
  external = null,
}: ImageDropzoneProps) {
  const { t, formatBytes } = useLocale()
  const copy = t.upload
  const { upload, uploadState, error } = slot
  const dz = useSlotDropzone(slot, reservedBytes, upload !== null || !!external)
  const { registerPicker } = usePanelState()
  const { open: openFilePicker } = dz

  useEffect(() => {
    if (!pickerRole) return
    return registerPicker(pickerRole, openFilePicker)
  }, [registerPicker, pickerRole, openFilePicker])
  const ids = {
    root: `${id}-drop`,
    label: `${id}-label`,
    hint: `${id}-hint`,
    error: `${id}-error`,
    required: `${id}-required`,
  }
  const describedBy = [
    ids.hint,
    error && ids.error,
    requiredError && ids.required,
  ]
    .filter(Boolean)
    .join(" ")

  const status = dz.isProcessing
    ? copy.checking
    : upload && uploadState
      ? copy.selected(upload.name, copy.state[uploadState])
      : ""

  return (
    <div className="flex min-w-0 flex-col">
      {/* Backs the native picker only; the drop area is the accessible control. */}
      <input
        {...dz.getInputProps({
          className: "sr-only",
          "aria-label": chooseLabel,
        })}
        aria-hidden
      />

      {upload && uploadState ? (
        <div
          {...dz.getRootProps()}
          data-drag={dz.dragState}
          className="rounded-lg data-[drag=accept]:ring-2 data-[drag=accept]:ring-ring/50 data-[drag=reject]:ring-2 data-[drag=reject]:ring-destructive/40"
        >
          <SelectedImage
            image={upload}
            uploadState={uploadState}
            alt={previewAlt(upload.name)}
            replaceId={`${id}-replace`}
            replaceRef={dz.replaceRef}
            describedBy={error ? ids.error : undefined}
            onReplace={dz.open}
            onRemove={dz.handleRemove}
          />
        </div>
      ) : external ? (
        <div
          {...dz.getRootProps()}
          data-drag={dz.dragState}
          className="rounded-lg data-[drag=accept]:ring-2 data-[drag=accept]:ring-ring/50 data-[drag=reject]:ring-2 data-[drag=reject]:ring-destructive/40"
        >
          {external({ openFilePicker: dz.open, remove: dz.handleRemove })}
        </div>
      ) : (
        <div
          {...dz.getRootProps({ role: "button", id: ids.root })}
          aria-labelledby={ids.label}
          aria-describedby={describedBy}
          aria-invalid={requiredError ? true : undefined}
          aria-busy={dz.isProcessing || undefined}
          data-drag={dz.dragState}
          data-invalid={error || requiredError ? "" : undefined}
          className="group/drop flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-4 py-6 text-center transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 data-invalid:border-destructive/60 data-[drag=accept]:border-ring data-[drag=accept]:bg-muted/60 data-[drag=reject]:border-destructive/60 data-[drag=reject]:bg-destructive/5"
        >
          <DropPrompt
            chooseLabel={chooseLabel}
            labelId={ids.label}
            hintId={ids.hint}
            message={promptText(copy, dz.dragState, dz.isProcessing)}
            requirements={copy.requirements(
              formatBytes(IMAGE_LIMITS.maxFileBytes)
            )}
          />
        </div>
      )}

      {requiredError && !upload && !external && (
        <p id={ids.required} className="pt-2 text-xs/relaxed text-destructive">
          {requiredError}
        </p>
      )}

      {/* Live regions stay mounted so screen readers announce changes. */}
      <div role="alert" className={cn(error && "pt-2")}>
        {error && (
          <ImageError
            rejection={error}
            keptCurrent={upload !== null || !!external}
            contentId={ids.error}
            onDismiss={dz.handleDismiss}
          />
        )}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}
