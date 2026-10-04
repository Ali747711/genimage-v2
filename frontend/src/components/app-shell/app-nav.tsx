import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { buttonVariants } from "@/components/ui/button"
import { pageHref, type PageId } from "@/lib/pages"
import { cn } from "@/lib/utils"

import { NAV_ITEMS } from "./nav-items"

interface AppNavProps {
  currentPage: PageId
  /** Called on every link click (the mobile sheet closes itself). */
  onNavigate?: () => void
  className?: string
  itemClassName?: string
}

/** Primary navigation as plain hash links; the active page is marked. */
export function AppNav({
  currentPage,
  onNavigate,
  className,
  itemClassName,
}: AppNavProps) {
  const { t } = useLocale()

  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {NAV_ITEMS.map((item) => {
        const isActive = item.id === currentPage
        return (
          <li key={item.id}>
            <a
              href={pageHref(item.id)}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "h-8 px-2.5 text-xs font-medium text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground",
                itemClassName
              )}
            >
              <HugeiconsIcon
                icon={item.icon}
                strokeWidth={2}
                data-icon="inline-start"
                aria-hidden
              />
              {t.shell[item.labelKey]}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
