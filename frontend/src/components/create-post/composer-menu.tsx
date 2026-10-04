import {
  Album02Icon,
  ImageUpload01Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { usePanelState } from "@/components/create-post/panel-state"
import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * The composer's "+": add or replace the product photo, pick a gallery
 * inspiration or upload one. Each item opens the matching panel section as
 * well, so the chosen image is visible where it can be reviewed or removed.
 */
export function AddImageMenu() {
  const { t } = useLocale()
  const copy = t.form
  const { openPicker, reveal, setGalleryOpen } = usePanelState()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="size-9 shrink-0 rounded-full max-md:size-11"
            aria-label={t.composer.addImage}
          />
        }
      >
        <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{copy.product.title}</DropdownMenuLabel>
          <DropdownMenuItem
            className="min-h-9 max-md:min-h-11"
            onClick={() => openPicker("product")}
          >
            <HugeiconsIcon icon={ImageUpload01Icon} strokeWidth={2} />
            {copy.product.choose}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{copy.inspiration.title}</DropdownMenuLabel>
          <DropdownMenuItem
            className="min-h-9 max-md:min-h-11"
            onClick={() => {
              reveal("inspiration")
              setGalleryOpen(true)
            }}
          >
            <HugeiconsIcon icon={Album02Icon} strokeWidth={2} />
            {copy.inspiration.chooseGallery}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-9 max-md:min-h-11"
            onClick={() => openPicker("inspiration")}
          >
            <HugeiconsIcon icon={ImageUpload01Icon} strokeWidth={2} />
            {copy.inspiration.choose}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
