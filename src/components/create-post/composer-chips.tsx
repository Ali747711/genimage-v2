import type { ReactNode } from "react"
import {
  Album02Icon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import {
  usePanelState,
  type PanelSection,
} from "@/components/create-post/panel-state"
import { useLocale } from "@/components/locale-provider"
import { Spinner } from "@/components/ui/spinner"
import type { SlotImage } from "@/hooks/use-image-slot"
import { findGalleryImage } from "@/lib/inspiration-gallery"
import { cn } from "@/lib/utils"

/** Focuses the first of the candidate ids that exists, once revealed. */
function focusFirst(ids: readonly string[]) {
  window.requestAnimationFrame(() => {
    const target = ids
      .map((id) => document.getElementById(id))
      .find((element) => element !== null)
    if (!target) return
    target.focus()
    target.scrollIntoView({ block: "nearest" })
  })
}

interface ChipProps {
  section: PanelSection
  focusIds: readonly string[]
  /** Visible role name ("Product" / "Inspiration"). */
  title: string
  /** File or gallery label; null while nothing is chosen. */
  name: string | null
  /** Screen-reader detail: the choose prompt or the upload state. */
  detail: string
  thumbnail?: ReactNode
  busy?: boolean
  invalid?: boolean
}

/**
 * One attachment chip in the composer. Clicking opens the matching panel
 * section and moves focus to its control, so the composer always points
 * back at where an image is chosen or replaced.
 */
function Chip({
  section,
  focusIds,
  title,
  name,
  detail,
  thumbnail,
  busy = false,
  invalid = false,
}: ChipProps) {
  const { reveal } = usePanelState()
  const missing = name === null

  return (
    <button
      type="button"
      data-state={missing ? "missing" : "selected"}
      aria-invalid={invalid || undefined}
      onClick={() => {
        reveal(section)
        focusFirst(focusIds)
      }}
      className={cn(
        "inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border bg-background pr-2.5 pl-1 text-xs font-medium text-foreground transition-colors outline-none hover:bg-muted max-md:h-11 max-md:pl-1.5",
        missing &&
          "border-dashed pl-2.5 text-muted-foreground hover:text-foreground",
        invalid && "border-destructive text-destructive"
      )}
    >
      {missing ? (
        <HugeiconsIcon
          icon={PlusSignIcon}
          strokeWidth={2}
          aria-hidden
          className="size-3.5 shrink-0"
        />
      ) : (
        thumbnail
      )}
      <span className="shrink-0">{title}</span>
      {name && (
        <span className="min-w-0 truncate font-normal text-muted-foreground">
          {name}
        </span>
      )}
      {!missing &&
        (busy ? (
          <Spinner role="presentation" aria-hidden className="size-3.5" />
        ) : (
          <HugeiconsIcon
            icon={Tick02Icon}
            strokeWidth={2.5}
            aria-hidden
            className="size-3.5 shrink-0 text-primary"
          />
        ))}
      <span className="sr-only">: {detail}</span>
    </button>
  )
}

function Thumb({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-foreground/10 max-md:size-8">
      <img src={src} alt={alt} decoding="async" className="size-full object-cover" />
    </span>
  )
}

function uploadDetail(
  upload: SlotImage,
  state: "uploading" | "uploaded" | null,
  copy: { uploading: string; uploaded: string }
): string {
  return state ? copy[state] : upload.name
}

/** Product and inspiration as attachment chips above the composer text. */
export function ComposerChips() {
  const { t, locale } = useLocale()
  const { product, inspiration, submitAttempted } = useCreatePost()

  const gallery =
    inspiration.selection?.source === "gallery"
      ? findGalleryImage(inspiration.selection.id)
      : undefined
  const inspirationUpload = inspiration.upload

  return (
    <>
      <Chip
        section="product"
        focusIds={[FOCUS_IDS.productReplace, FOCUS_IDS.productDrop]}
        title={t.form.product.title}
        name={product.upload?.name ?? null}
        detail={
          product.upload
            ? uploadDetail(product.upload, product.uploadState, t.upload.state)
            : t.form.product.choose
        }
        thumbnail={
          product.upload && <Thumb src={product.upload.previewUrl} />
        }
        busy={product.isUploading}
        invalid={submitAttempted && !product.upload}
      />
      <Chip
        section="inspiration"
        focusIds={[
          FOCUS_IDS.inspirationChange,
          FOCUS_IDS.inspirationReplace,
          FOCUS_IDS.inspirationDrop,
        ]}
        title={t.form.inspiration.title}
        name={gallery?.label[locale] ?? inspirationUpload?.name ?? null}
        detail={
          gallery
            ? t.form.inspiration.galleryBadge
            : inspirationUpload
              ? uploadDetail(
                  inspirationUpload,
                  inspiration.uploadState,
                  t.upload.state
                )
              : t.form.inspiration.required
        }
        thumbnail={
          gallery ? (
            <span className="relative">
              <Thumb src={gallery.src} />
              <HugeiconsIcon
                icon={Album02Icon}
                strokeWidth={2}
                aria-hidden
                className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-background p-px text-muted-foreground"
              />
            </span>
          ) : (
            inspirationUpload && <Thumb src={inspirationUpload.previewUrl} />
          )
        }
        busy={inspiration.isUploading}
        invalid={submitAttempted && !inspiration.selection}
      />
    </>
  )
}
