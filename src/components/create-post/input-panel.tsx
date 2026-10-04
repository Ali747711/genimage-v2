import { useCreatePost } from "@/components/create-post/create-post-provider"
import { BriefFields } from "@/components/create-post/brief-fields"
import { ImageDropzone } from "@/components/create-post/image-dropzone"
import { InspirationStep } from "@/components/create-post/inspiration-step"
import { PanelSection } from "@/components/create-post/panel-section"
import { useLocale } from "@/components/locale-provider"
import { findGalleryImage } from "@/lib/inspiration-gallery"

const PANEL_HEADING_ID = "input-panel-heading"

/**
 * The left input panel: three collapsible sections (Product, Inspiration,
 * Details). Deliberately not a <form>: pressing Enter in a field must never
 * start a paid generation; only the composer's send button does.
 */
export function InputPanel() {
  const { t, locale } = useLocale()
  const copy = t.form
  const { product, inspiration, brief, submitAttempted } = useCreatePost()

  const productName = brief.values.productName.trim()
  const detailsInvalid = Object.values(brief.errors).some(Boolean)
  const galleryPick =
    inspiration.selection?.source === "gallery"
      ? findGalleryImage(inspiration.selection.id)
      : undefined
  const inspirationSummary =
    galleryPick?.label[locale] ?? inspiration.upload?.name ?? null

  return (
    <aside
      aria-labelledby={PANEL_HEADING_ID}
      // The named grid areas exist only at lg+, so grid-area must be scoped
      // too: unscoped, every child would resolve to the same implicit cell.
      className="min-w-0 max-lg:mx-4 max-lg:mt-4 max-lg:rounded-xl max-lg:border max-lg:bg-card lg:sticky lg:top-14 lg:max-h-[calc(100svh-3.5rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:[grid-area:panel]"
    >
      <div className="flex flex-col gap-0.5 border-b px-4 pt-4 pb-3">
        <h2
          id={PANEL_HEADING_ID}
          className="font-heading text-sm font-medium tracking-tight"
        >
          {copy.heading}
        </h2>
        <p className="text-xs text-muted-foreground">{copy.description}</p>
      </div>

      <div className="flex flex-col divide-y">
        <PanelSection
          id="product"
          number={1}
          title={copy.product.title}
          note={copy.product.note}
          summary={product.upload?.name ?? null}
          complete={product.uploadState === "uploaded"}
          busy={product.isUploading}
          invalid={submitAttempted && !product.upload}
        >
          <ImageDropzone
            id="product-image"
            pickerRole="product"
            chooseLabel={copy.product.choose}
            previewAlt={copy.product.previewAlt}
            slot={product}
            reservedBytes={inspiration.upload?.bytes ?? 0}
            requiredError={
              submitAttempted && !product.upload ? copy.product.required : null
            }
          />
        </PanelSection>

        <PanelSection
          id="inspiration"
          number={2}
          title={copy.inspiration.title}
          note={copy.inspiration.note}
          summary={inspirationSummary}
          complete={!!galleryPick || inspiration.uploadState === "uploaded"}
          busy={inspiration.isUploading}
          invalid={submitAttempted && !inspiration.selection}
        >
          <InspirationStep />
        </PanelSection>

        <PanelSection
          id="details"
          number={3}
          title={copy.details.title}
          note={copy.details.note}
          summary={productName || null}
          complete={productName !== "" && !detailsInvalid}
          invalid={detailsInvalid}
        >
          <BriefFields />
        </PanelSection>
      </div>
    </aside>
  )
}
