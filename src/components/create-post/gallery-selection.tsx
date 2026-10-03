import {
  Album02Icon,
  Delete02Icon,
  ImageUpload01Icon,
  RefreshIcon,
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
import type { GalleryImage } from "@/lib/inspiration-gallery"

interface GallerySelectionProps {
  image: GalleryImage
  changeId: string
  onChange: () => void
  onUpload: () => void
  onRemove: () => void
}

/**
 * The curated image chosen as inspiration, laid out like an uploaded file so
 * both sources read the same. It is a static app asset: no upload state.
 */
export function GallerySelection({
  image,
  changeId,
  onChange,
  onUpload,
  onRemove,
}: GallerySelectionProps) {
  const { t, locale } = useLocale()
  const copy = t.form.inspiration
  const label = image.label[locale]

  return (
    <Attachment
      orientation="vertical"
      state="done"
      className="w-full flex-row items-center has-data-[slot=attachment-content]:w-full"
    >
      <AttachmentMedia
        variant="image"
        className="aspect-auto h-48 sm:h-56 *:[img]:aspect-auto *:[img]:h-full *:[img]:object-contain"
      >
        <img
          src={image.src}
          alt={image.alt[locale]}
          width={image.width}
          height={image.height}
          decoding="async"
          draggable={false}
        />
        <Badge variant="secondary" className="absolute top-2 left-2">
          <HugeiconsIcon
            icon={Album02Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {copy.galleryBadge}
        </Badge>
      </AttachmentMedia>

      <AttachmentContent className="flex-[1_1_10rem]">
        <AttachmentTitle title={label}>{label}</AttachmentTitle>
        <AttachmentDescription className="tabular-nums">
          {copy.galleryBadge} · {image.width} × {image.height}
        </AttachmentDescription>
      </AttachmentContent>

      <AttachmentActions className="max-w-full flex-wrap gap-1 group-data-[orientation=vertical]/attachment:static">
        <AttachmentAction
          id={changeId}
          variant="outline"
          size="lg"
          className="max-md:h-11"
          aria-label={copy.changeLabel(label)}
          onClick={onChange}
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {copy.change}
        </AttachmentAction>
        <AttachmentAction
          variant="ghost"
          size="lg"
          className="max-md:h-11"
          onClick={onUpload}
        >
          <HugeiconsIcon
            icon={ImageUpload01Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {copy.uploadOwn}
        </AttachmentAction>
        <AttachmentAction
          variant="ghost"
          size="lg"
          className="max-md:h-11"
          aria-label={copy.removeLabel(label)}
          onClick={onRemove}
        >
          <HugeiconsIcon
            icon={Delete02Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {t.upload.remove}
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  )
}
