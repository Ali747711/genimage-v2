import { useRef } from "react"
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { Badge } from "@/components/ui/badge"
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useMasonry } from "@/hooks/use-masonry"
import {
  INSPIRATION_GALLERY,
  type GalleryImage,
} from "@/lib/inspiration-gallery"
import { cn } from "@/lib/utils"

interface GalleryCardProps {
  image: GalleryImage
  idPrefix: string
  checked: boolean
  inUse: boolean
}

function GalleryCard({ image, idPrefix, checked, inUse }: GalleryCardProps) {
  const { t, locale } = useLocale()
  const id = `${idPrefix}-${image.id}`
  const ids = {
    title: `${id}-title`,
    image: `${id}-image`,
    state: `${id}-state`,
  }

  return (
    <FieldLabel
      htmlFor={id}
      data-masonry-tile
      // A masonry tile: ring + badge + radio dot mark the pick, so selection
      // never relies on colour alone. Overrides the stock bordered-field
      // padding and radius so the image runs edge to edge.
      className="group/tile relative block w-full cursor-pointer self-start overflow-hidden rounded-xl border bg-card p-0 shadow-xs transition-shadow hover:shadow-md has-data-checked:border-primary has-data-checked:ring-2 has-data-checked:ring-primary/30 has-[>[data-slot=field]]:rounded-xl *:data-[slot=field]:p-0"
    >
      <Field className="gap-0">
        {/* Intrinsic size reserves the real aspect ratio; contain = no crop. */}
        <div className="relative bg-muted">
          <img
            id={ids.image}
            src={image.src}
            width={image.width}
            height={image.height}
            alt={image.alt[locale]}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="block h-auto w-full object-contain"
          />
          <span
            id={ids.state}
            className="absolute top-2 left-2 flex flex-col items-start gap-1"
          >
            {checked && (
              <Badge>
                <HugeiconsIcon
                  icon={CheckmarkCircle02Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                  aria-hidden
                />
                {t.gallery.selected}
              </Badge>
            )}
            {inUse && <Badge variant="secondary">{t.gallery.inUse}</Badge>}
          </span>
        </div>
        <div className="flex items-start gap-2 border-t px-2.5 py-2">
          <RadioGroupItem
            id={id}
            value={image.id}
            aria-labelledby={ids.title}
            aria-describedby={`${ids.image} ${ids.state}`}
            className="mt-px"
          />
          <FieldTitle id={ids.title} className="leading-snug">
            {image.label[locale]}
          </FieldTitle>
        </div>
      </Field>
    </FieldLabel>
  )
}

interface GalleryGridProps {
  /** Unique per rendered grid (page vs dialog) to keep element ids unique. */
  idPrefix: string
  /** The pending pick in this grid (not yet applied to the form). */
  value: string | null
  onValueChange: (id: string) => void
  /** The gallery image currently used by the form, if any. */
  activeId: string | null
  className?: string
}

/**
 * Curated images as a row-major masonry of radio tiles: a CSS grid whose
 * tiles span fixed-height rows (`useMasonry`), so each image keeps its real
 * aspect ratio and the arrow keys move to the visually adjacent tile. The
 * pick stays pending until the caller applies it ("Use this inspiration"),
 * so browsing can never discard an uploaded inspiration by accident.
 */
export function GalleryGrid({
  idPrefix,
  value,
  onValueChange,
  activeId,
  className,
}: GalleryGridProps) {
  const { t } = useLocale()
  const gridRef = useRef<HTMLDivElement>(null)
  useMasonry(gridRef)

  return (
    <RadioGroup
      ref={gridRef}
      aria-label={t.gallery.gridLabel}
      value={value ?? ""}
      onValueChange={(next: unknown) => {
        if (typeof next === "string") onValueChange(next)
      }}
      className={cn(
        "grid-cols-2 items-start gap-3 [grid-auto-rows:4px] sm:grid-cols-3 xl:grid-cols-4",
        className
      )}
    >
      {INSPIRATION_GALLERY.map((image) => (
        <GalleryCard
          key={image.id}
          image={image}
          idPrefix={idPrefix}
          checked={image.id === value}
          inUse={image.id === activeId}
        />
      ))}
    </RadioGroup>
  )
}
