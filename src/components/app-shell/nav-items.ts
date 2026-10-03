import { Album02Icon, ImageAdd02Icon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"

import type { PageId } from "@/lib/pages"
import { strings } from "@/lib/strings"

export interface NavItem {
  id: PageId
  label: string
  icon: IconSvgElement
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "create", label: strings.nav.createPost, icon: ImageAdd02Icon },
  { id: "inspiration", label: strings.nav.inspiration, icon: Album02Icon },
]
