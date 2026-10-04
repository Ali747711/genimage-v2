import { useRef, useState } from "react"
import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { GalleryGrid } from "@/components/inspiration/gallery-grid"
import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const HINT_ID = "gallery-dialog-hint"

interface GalleryPickerProps {
  activeId: string | null
  hasUpload: boolean
  onUse: (id: string) => void
}

// The popup unmounts when closed, so each opening starts from the image in
// use rather than an abandoned earlier pick.
function GalleryPicker({ activeId, hasUpload, onUse }: GalleryPickerProps) {
  const { t } = useLocale()
  const [pending, setPending] = useState<string | null>(activeId)
  const hint = !pending
    ? t.gallery.noneSelected
    : hasUpload
      ? t.gallery.replacesUpload
      : null

  return (
    <>
      <div className="-mx-4 min-h-0 overflow-y-auto px-4 py-1">
        <GalleryGrid
          idPrefix="dialog-gallery"
          value={pending}
          onValueChange={setPending}
          activeId={activeId}
          className="sm:grid-cols-3 md:grid-cols-4"
        />
      </div>
      {/* Column on phones (full-width buttons), one row from sm up. */}
      <DialogFooter className="flex-col sm:flex-row sm:items-center sm:justify-between">
        {hint && (
          <p id={HINT_ID} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
          <DialogClose
            render={
              <Button variant="outline" size="lg" className="max-md:h-11" />
            }
          >
            {t.gallery.cancel}
          </DialogClose>
          <Button
            size="lg"
            className="aria-disabled:opacity-50 max-md:h-11"
            disabled={!pending}
            focusableWhenDisabled
            aria-describedby={hint ? HINT_ID : undefined}
            onClick={() => pending && onUse(pending)}
          >
            {t.gallery.use}
          </Button>
        </div>
      </DialogFooter>
    </>
  )
}

interface GalleryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeId: string | null
  hasUpload: boolean
  onUse: (id: string) => void
  /** Element to focus after a pick was applied (the trigger may be gone). */
  focusAfterUseId: string
}

/** Create post step 2 picker: the curated grid inside a modal dialog. */
export function GalleryDialog({
  open,
  onOpenChange,
  activeId,
  hasUpload,
  onUse,
  focusAfterUseId,
}: GalleryDialogProps) {
  const { t } = useLocale()
  const usedRef = useRef(false)

  const handleUse = (id: string) => {
    usedRef.current = true
    onUse(id)
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) usedRef.current = false
        onOpenChange(next)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-3xl"
        finalFocus={() =>
          usedRef.current ? document.getElementById(focusAfterUseId) : true
        }
      >
        <DialogHeader className="pr-10">
          <DialogTitle>{t.gallery.dialogTitle}</DialogTitle>
          <DialogDescription>{t.gallery.dialogDescription}</DialogDescription>
        </DialogHeader>
        <GalleryPicker
          activeId={activeId}
          hasUpload={hasUpload}
          onUse={handleUse}
        />
        <DialogClose
          render={
            <Button
              variant="ghost"
              size="icon-lg"
              className="absolute top-2 right-2 max-md:size-11"
            />
          }
          aria-label={t.gallery.close}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden />
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
