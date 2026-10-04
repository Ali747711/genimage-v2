import { useState } from "react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import { ImageDropzone } from "@/components/create-post/image-dropzone"
import { GalleryGrid } from "@/components/inspiration/gallery-grid"
import { useLocale } from "@/components/locale-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { findGalleryImage } from "@/lib/inspiration-gallery"
import { pageHref } from "@/lib/pages"
import { cn } from "@/lib/utils"

const USE_HINT_ID = "inspiration-use-hint"

/** One line naming the inspiration the form currently uses. */
function CurrentInspiration() {
  const { t, locale } = useLocale()
  const { inspiration } = useCreatePost()
  const { selection } = inspiration
  const text =
    selection?.source === "upload"
      ? t.gallery.currentUpload(selection.image.name)
      : selection?.source === "gallery"
        ? (findGalleryImage(selection.id)?.label[locale] ??
          t.gallery.currentNone)
        : t.gallery.currentNone

  return (
    <p className="flex min-w-0 flex-col text-xs/relaxed">
      <span className="text-muted-foreground">{t.gallery.current}</span>
      <span className="truncate font-medium" title={text}>
        {text}
      </span>
    </p>
  )
}

/**
 * Inspiration page: a Meta-style masonry of the curated set with a pending
 * pick, a floating action bar to apply it, and "Upload your own" bound to
 * the same inspiration slot.
 */
export function InspirationPage() {
  const { t } = useLocale()
  const { inspiration, product, chooseGalleryInspiration, requestFocus } =
    useCreatePost()
  const activeGalleryId =
    inspiration.selection?.source === "gallery"
      ? inspiration.selection.id
      : null
  const [pending, setPending] = useState<string | null>(activeGalleryId)

  const hint = !pending
    ? t.gallery.noneSelected
    : inspiration.upload
      ? t.gallery.replacesUpload
      : null

  const applyPending = () => {
    if (!pending) return
    chooseGalleryInspiration(pending)
    requestFocus(FOCUS_IDS.inspirationChange)
    window.location.hash = pageHref("create")
  }

  return (
    <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-5 px-4 py-5 md:px-6 lg:px-8 lg:py-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-xl font-semibold tracking-tight">
          {t.pages.inspiration.title}
        </h1>
        <p className="max-w-prose text-xs/relaxed text-muted-foreground">
          {t.gallery.pageIntro}
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8">
        <section
          aria-labelledby="gallery-heading"
          className="flex min-w-0 flex-col gap-3"
        >
          <h2 id="gallery-heading" className="font-heading text-sm font-medium">
            {t.gallery.pickHeading}
          </h2>

          <GalleryGrid
            idPrefix="page-gallery"
            value={pending}
            onValueChange={setPending}
            activeId={activeGalleryId}
          />

          {/* Floats over the masonry while it scrolls past. */}
          <div className="sticky bottom-3 z-10 flex max-w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border bg-background/95 py-2 pr-2 pl-4 shadow-composer backdrop-blur supports-backdrop-filter:bg-background/85 sm:w-fit sm:self-end">
            <p id={USE_HINT_ID} className="text-xs text-muted-foreground">
              {hint}
            </p>
            <Button
              size="lg"
              className="aria-disabled:opacity-50 max-md:h-11 max-md:w-full"
              disabled={!pending}
              focusableWhenDisabled
              aria-describedby={hint ? USE_HINT_ID : undefined}
              onClick={applyPending}
            >
              {t.gallery.use}
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                strokeWidth={2}
                data-icon="inline-end"
                aria-hidden
              />
            </Button>
          </div>
        </section>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20">
          <Card size="sm">
            <CardHeader>
              <CardTitle>
                <h2>{t.gallery.uploadTitle}</h2>
              </CardTitle>
              <CardDescription>{t.gallery.uploadNote}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <ImageDropzone
                id="inspiration-page-image"
                chooseLabel={t.form.inspiration.choose}
                previewAlt={t.form.inspiration.previewAlt}
                slot={inspiration}
                reservedBytes={product.upload?.bytes ?? 0}
              />
              <CurrentInspiration />
              {inspiration.selection && (
                <a
                  href={pageHref("create")}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "max-md:h-11"
                  )}
                >
                  {t.gallery.continue}
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    strokeWidth={2}
                    data-icon="inline-end"
                    aria-hidden
                  />
                </a>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
