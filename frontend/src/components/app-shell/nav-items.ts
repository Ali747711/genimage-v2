import { Album02Icon, ImageAdd02Icon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"

import type { Messages } from "@/lib/i18n"
import type { PageId } from "@/lib/pages"

export interface NavItem {
  id: PageId
  /** Key into the shell messages, so labels follow the UI language. */
  labelKey: keyof Pick<Messages["shell"], "createPost" | "inspiration">
  icon: IconSvgElement
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "create", labelKey: "createPost", icon: ImageAdd02Icon },
  { id: "inspiration", labelKey: "inspiration", icon: Album02Icon },
]
