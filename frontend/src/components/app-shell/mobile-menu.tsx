import { useState } from "react"
import { Cancel01Icon, Menu01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { PageId } from "@/lib/pages"
import { cn } from "@/lib/utils"

import { AppNav } from "./app-nav"
import { LanguageToggle } from "./language-toggle"
import { useStatusCopy } from "./status-pill"

const LANGUAGE_LABEL_ID = "mobile-ui-language-label"

const DOT_TONE = {
  loading: "bg-muted-foreground/50",
  ready: "bg-success",
  fixture: "bg-warning",
  warning: "bg-warning",
  down: "bg-destructive",
} as const

/** Phone navigation: nav, server status and UI language in a left Sheet. */
export function MobileMenu({ currentPage }: { currentPage: PageId }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const status = useStatusCopy()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            // 44px tap target; hidden where the inline nav is shown.
            className="size-11 md:hidden"
            aria-label={t.shell.toggleSidebar}
          />
        }
      >
        <HugeiconsIcon icon={Menu01Icon} strokeWidth={2} className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="left"
        showCloseButton={false}
        className="gap-0 p-0 data-[side=left]:w-[min(20rem,85vw)]"
      >
        <SheetHeader className="flex-row items-start justify-between gap-3 border-b px-4 py-3">
          <div className="flex flex-col gap-0.5">
            <SheetTitle>{t.shell.sheetTitle}</SheetTitle>
            <SheetDescription>{t.shell.sheetDescription}</SheetDescription>
          </div>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="-mt-1 -mr-2 size-11"
                aria-label={t.gallery.close}
              />
            }
          >
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
          </SheetClose>
        </SheetHeader>

        <nav aria-label={t.shell.navLabel} className="p-3">
          <AppNav
            currentPage={currentPage}
            onNavigate={() => setOpen(false)}
            className="flex-col items-stretch"
            itemClassName="h-11 w-full justify-start text-sm"
          />
        </nav>

        <Separator />

        <div className="flex items-start gap-2.5 px-4 py-3 text-xs/relaxed">
          <span
            aria-hidden
            className={cn(
              "mt-1.5 size-2 shrink-0 rounded-full",
              DOT_TONE[status.tone]
            )}
          />
          <p className="flex min-w-0 flex-col">
            <span className="font-medium">{status.title}</span>
            <span className="text-muted-foreground">{status.detail}</span>
            {status.modeName && (
              <span className="text-muted-foreground">
                {t.status.mode(status.modeName)}
              </span>
            )}
          </p>
        </div>

        <Separator />

        <div className="flex flex-col gap-2 px-4 py-3">
          <span
            id={LANGUAGE_LABEL_ID}
            className="text-[0.625rem] font-medium text-muted-foreground"
          >
            {t.status.language}
          </span>
          <LanguageToggle labelledBy={LANGUAGE_LABEL_ID} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
