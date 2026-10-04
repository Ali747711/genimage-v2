import { Album02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import { GallerySelection } from "@/components/create-post/gallery-selection"
import { ImageDropzone } from "@/components/create-post/image-dropzone"
import { usePanelState } from "@/components/create-post/panel-state"
import { GalleryDialog } from "@/components/inspiration/gallery-dialog"
import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import { FieldSeparator } from "@/components/ui/field"
import { findGalleryImage } from "@/lib/inspiration-gallery"

// Rendered by ImageDropzone for the "inspiration-image" id prefix.
const REQUIRED_ID = "inspiration-image-required"

/**
 * Section 2. Exactly one inspiration: a gallery pick replaces an upload and a
 * chosen file replaces a gallery pick, both through the same image slot. The
 * picker dialog's open state is shared so the composer's "+" can open it.
 */
export function InspirationStep() {
  const { t } = useLocale()
  const copy = t.form.inspiration
  const { inspiration, product, submitAttempted, chooseGalleryInspiration } =
    useCreatePost()
  const { galleryOpen, setGalleryOpen } = usePanelState()

  const { selection, upload } = inspiration
  const galleryImage =
    selection?.source === "gallery" ? findGalleryImage(selection.id) : undefined
  const missing = submitAttempted && !selection
  const openDialog = () => setGalleryOpen(true)

  const galleryButton = (
    <Button
      variant="outline"
      size="lg"
      className="w-full max-md:h-11"
      aria-describedby={missing ? REQUIRED_ID : undefined}
      onClick={openDialog}
    >
      <HugeiconsIcon
        icon={Album02Icon}
        strokeWidth={2}
        data-icon="inline-start"
        aria-hidden
      />
      {copy.chooseGallery}
    </Button>
  )

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {!selection && (
        <>
          {galleryButton}
          <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
            {copy.or}
          </FieldSeparator>
        </>
      )}

      <ImageDropzone
        id="inspiration-image"
        pickerRole="inspiration"
        chooseLabel={copy.choose}
        previewAlt={copy.previewAlt}
        slot={inspiration}
        reservedBytes={product.upload?.bytes ?? 0}
        requiredError={missing ? copy.required : null}
        external={
          galleryImage
            ? ({ openFilePicker, remove }) => (
                <GallerySelection
                  image={galleryImage}
                  changeId={FOCUS_IDS.inspirationChange}
                  onChange={openDialog}
                  onUpload={openFilePicker}
                  onRemove={remove}
                />
              )
            : null
        }
      />

      {upload && galleryButton}

      <GalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        activeId={galleryImage?.id ?? null}
        hasUpload={upload !== null}
        onUse={chooseGalleryInspiration}
        focusAfterUseId={FOCUS_IDS.inspirationChange}
      />
    </div>
  )
}
