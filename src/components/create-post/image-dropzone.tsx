import { useCallback, useRef } from "react"
import { ImageUpload01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { flushSync } from "react-dom"
import { useDropzone, type FileRejection } from "react-dropzone"

import {
  ImageError,
  SelectedImage,
} from "@/components/create-post/image-attachments"
import type { ImageSlotControls, UploadState } from "@/hooks/use-image-slot"
import {
  ACCEPTED_IMAGE_TYPES,
  formatBytes,
  IMAGE_LIMITS,
  peekImageFacts,
  toImageRejection,
  validateImageFile,
} from "@/lib/image-file"
import { strings } from "@/lib/strings"
import { cn } from "@/lib/utils"

const copy = strings.upload
const REQUIREMENTS = copy.requirements(formatBytes(IMAGE_LIMITS.maxFileBytes))

type DragState = "accept" | "reject" | undefined

function useSlotDropzone(slot: ImageSlotControls, reservedBytes: number) {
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
    noClick: upload !== null,
    noKeyboard: upload !== null,
    validator,
    onDrop: (accepted: File[], rejections: FileRejection[]) => {
      const rejection = toImageRejection(accepted, rejections)
      if (rejection) return reject(rejection)
      const [file] = accepted
      if (!file) return
      const hadFocus = document.activeElement === dropzone.rootRef.current
      flushSync(() => selectUpload(file, peekImageFacts(file)))
      // The drop area stops being focusable once it holds an image; move
      // keyboard users to Replace instead of losing focus to the body.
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

function promptText(dragState: DragState, isProcessing: boolean): string {
  if (dragState === "accept") return copy.dropAccept
  if (dragState === "reject") return copy.dropReject
  return isProcessing ? copy.checking : copy.dragHint
}

interface DropPromptProps {
  chooseLabel: string
  labelId: string
  hintId: string
  message: string
}

function DropPrompt({
  chooseLabel,
  labelId,
  hintId,
  message,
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
        {REQUIREMENTS}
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
  uploadState?: UploadState
}

/**
 * File selection for one image role. Drag-and-drop, click, Enter/Space and
 * paste all go through react-dropzone and the same validation. Selection is
 * local only: nothing here makes a network request.
 */
export function ImageDropzone({
  id,
  chooseLabel,
  previewAlt,
  slot,
  reservedBytes,
  uploadState = "local",
}: ImageDropzoneProps) {
  const { upload, error } = slot
  const dz = useSlotDropzone(slot, reservedBytes)
  const ids = { label: `${id}-label`, hint: `${id}-hint`, error: `${id}-error` }

  const status = dz.isProcessing
    ? copy.checking
    : upload
      ? copy.selected(upload.file.name, copy.state[uploadState])
      : ""

  return (
    <div className="flex min-w-0 flex-col">
      {/* Backs the native picker only; the drop area is the accessible control. */}
      <input {...dz.getInputProps({ className: "sr-only" })} aria-hidden />

      {upload ? (
        <div
          {...dz.getRootProps()}
          data-drag={dz.dragState}
          className="rounded-lg data-[drag=accept]:ring-2 data-[drag=accept]:ring-ring/50 data-[drag=reject]:ring-2 data-[drag=reject]:ring-destructive/40"
        >
          <SelectedImage
            image={upload}
            uploadState={uploadState}
            alt={previewAlt(upload.file.name)}
            replaceRef={dz.replaceRef}
            describedBy={error ? ids.error : undefined}
            onReplace={dz.open}
            onRemove={dz.handleRemove}
          />
        </div>
      ) : (
        <div
          {...dz.getRootProps({ role: "button" })}
          aria-labelledby={ids.label}
          aria-describedby={error ? `${ids.hint} ${ids.error}` : ids.hint}
          aria-busy={dz.isProcessing || undefined}
          data-drag={dz.dragState}
          data-invalid={error ? "" : undefined}
          className="group/drop flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-4 py-6 text-center transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 data-invalid:border-destructive/50 data-[drag=accept]:border-ring data-[drag=accept]:bg-muted/60 data-[drag=reject]:border-destructive/60 data-[drag=reject]:bg-destructive/5"
        >
          <DropPrompt
            chooseLabel={chooseLabel}
            labelId={ids.label}
            hintId={ids.hint}
            message={promptText(dz.dragState, dz.isProcessing)}
          />
        </div>
      )}

      {/* Live regions stay mounted so screen readers announce changes. */}
      <div role="alert" className={cn(error && "pt-2")}>
        {error && (
          <ImageError
            rejection={error}
            keptCurrent={upload !== null}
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
