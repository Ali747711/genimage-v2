import type { Ref } from "react"
import {
  AlertCircleIcon,
  Cancel01Icon,
  Delete02Icon,
  RefreshIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import type { SlotImage, UploadState } from "@/hooks/use-image-slot"
import type { Messages } from "@/lib/i18n"
import { IMAGE_LIMITS, type ImageRejection } from "@/lib/image-file"

// "uploading" dims the preview and shimmers the name until the server has
// stored the file; only then does it read as a finished upload ("done").
const ATTACHMENT_STATE = {
  uploading: "uploading",
  uploaded: "done",
} as const satisfies Record<UploadState, string>

function describeImage(
  { bytes, facts }: SlotImage,
  formatBytes: (bytes: number) => string
): string {
  const parts = [facts?.format.toUpperCase(), formatBytes(bytes)]
  if (facts) parts.push(`${facts.width} × ${facts.height}`)
  return parts.filter(Boolean).join(" · ")
}

interface SelectedImageProps {
  image: SlotImage
  uploadState: UploadState
  alt: string
  /** Id of the Replace button, so the composer chips can focus it. */
  replaceId: string
  replaceRef: Ref<HTMLButtonElement>
  describedBy?: string
  onReplace: () => void
  onRemove: () => void
}

/**
 * Compact, uncropped preview of the chosen file for the input panel. The
 * checkerboard behind the image keeps transparent PNG cut-outs readable.
 */
export function SelectedImage({
  image,
  uploadState,
  alt,
  replaceId,
  replaceRef,
  describedBy,
  onReplace,
  onRemove,
}: SelectedImageProps) {
  const { name, previewUrl, facts } = image
  const { t, formatBytes } = useLocale()
  const copy = t.upload

  return (
    <Attachment
      orientation="vertical"
      state={ATTACHMENT_STATE[uploadState]}
      data-upload-state={uploadState}
      // Vertical Attachment is a fixed 6–7.5rem tile; let it fill the column.
      className="w-full gap-2 has-data-[slot=attachment-content]:w-full"
    >
      <AttachmentMedia
        variant="image"
        className="aspect-auto h-36 bg-[image:repeating-conic-gradient(var(--color-muted)_0_25%,transparent_0_50%)] bg-size-[1rem_1rem] *:[img]:aspect-auto *:[img]:h-full *:[img]:object-contain"
      >
        <img
          src={previewUrl}
          alt={alt}
          width={facts?.width}
          height={facts?.height}
          decoding="async"
          draggable={false}
        />
        <Badge variant="secondary" className="absolute top-1.5 left-1.5">
          {uploadState === "uploading" ? (
            <Spinner data-icon="inline-start" role="presentation" aria-hidden />
          ) : (
            <HugeiconsIcon
              icon={Tick02Icon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
          )}
          {copy.state[uploadState]}
        </Badge>
      </AttachmentMedia>

      <AttachmentContent>
        <AttachmentTitle title={name}>{name}</AttachmentTitle>
        <AttachmentDescription className="tabular-nums">
          {describeImage(image, formatBytes)}
        </AttachmentDescription>
      </AttachmentContent>

      <AttachmentActions className="w-full flex-wrap gap-1 px-1 pb-1 group-data-[orientation=vertical]/attachment:static">
        <AttachmentAction
          id={replaceId}
          ref={replaceRef}
          variant="outline"
          size="lg"
          // ≥44px touch target on phones.
          className="max-md:h-11"
          aria-label={copy.replaceLabel(name)}
          aria-describedby={describedBy}
          onClick={onReplace}
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {copy.replace}
        </AttachmentAction>
        <AttachmentAction
          variant="ghost"
          size="lg"
          className="max-md:h-11"
          aria-label={copy.removeLabel(name)}
          onClick={onRemove}
        >
          <HugeiconsIcon
            icon={Delete02Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {copy.remove}
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  )
}

function rejectionMessage(
  rejection: ImageRejection,
  copy: Messages["upload"],
  formatBytes: (bytes: number) => string
): string {
  const { errors } = copy
  switch (rejection.code) {
    case "file-invalid-type":
      return errors.invalidType
    case "file-too-large":
      return errors.tooLarge(
        formatBytes(rejection.fileSize ?? 0),
        formatBytes(IMAGE_LIMITS.maxFileBytes)
      )
    case "too-many-files":
      return errors.tooMany
    case "combined-too-large":
      return errors.combinedTooLarge(formatBytes(IMAGE_LIMITS.maxCombinedBytes))
    case "image-unreadable":
      return errors.unreadable
    case "image-animated":
      return errors.animated
    case "image-too-many-pixels":
      return errors.tooManyPixels(IMAGE_LIMITS.maxPixels / 1_000_000)
    case "upload-rejected":
      return errors.serverRejected
    case "upload-unreachable":
      return errors.unreachable
    case "unknown":
      return errors.unknown
  }
}

interface ImageErrorProps {
  rejection: ImageRejection
  /** True when a valid image is still selected behind this failed attempt. */
  keptCurrent: boolean
  contentId: string
  onDismiss: () => void
}

/** A rejected file, explained in text so the error never relies on colour. */
export function ImageError({
  rejection,
  keptCurrent,
  contentId,
  onDismiss,
}: ImageErrorProps) {
  const { t, formatBytes } = useLocale()
  const copy = t.upload
  const reason = rejectionMessage(rejection, copy, formatBytes)
  const title = rejection.fileName ?? copy.rejectedFiles(rejection.fileCount)
  const message = keptCurrent ? `${reason} ${copy.keptCurrent}` : reason

  return (
    <Attachment state="error" className="w-full">
      <AttachmentMedia>
        <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} aria-hidden />
      </AttachmentMedia>
      <AttachmentContent id={contentId}>
        <AttachmentTitle title={title}>{title}</AttachmentTitle>
        {/* Stock error text is destructive/80 (4.1:1 on white); full opacity
            meets WCAG AA (4.8:1). Wraps so the whole reason stays readable. */}
        <AttachmentDescription className="whitespace-normal group-data-[state=error]/attachment:text-destructive">
          {message}
        </AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentAction
          size="icon-lg"
          className="max-md:size-11"
          aria-label={copy.dismissLabel}
          onClick={onDismiss}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden />
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  )
}
