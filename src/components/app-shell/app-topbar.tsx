import { useLocale } from "@/components/locale-provider"
import { pageHref, type PageId } from "@/lib/pages"

import { AppNav } from "./app-nav"
import { LanguageToggle } from "./language-toggle"
import { MobileMenu } from "./mobile-menu"
import { StatusPill } from "./status-pill"

interface AppTopbarProps {
  currentPage: PageId
}

/**
 * OpenRouter-style app bar: wordmark, primary nav, then the server status
 * pill and the UI language on the right. Below md the nav and the language
 * move into a Sheet behind the menu button.
 */
export function AppTopbar({ currentPage }: AppTopbarProps) {
  const { t } = useLocale()

  return (
    // z-30: above in-page sticky bars, below overlays (z-50).
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/85">
      <div className="mx-auto flex h-14 w-full max-w-[96rem] items-center gap-2 px-2 md:gap-3 md:px-5 lg:px-6">
        <MobileMenu currentPage={currentPage} />

        <a
          href={pageHref("create")}
          // 44px tap target on phones, compact beside the inline nav.
          className="flex h-9 shrink-0 items-center gap-2 rounded-md pr-2 pl-1 outline-none max-md:h-11"
        >
          <img
            src="/picture.png"
            alt=""
            width={28}
            height={28}
            decoding="async"
            className="size-7 rounded-md"
          />
          <span className="font-heading text-sm font-semibold tracking-tight">
            {t.app.name}
          </span>
        </a>

        <nav aria-label={t.shell.navLabel} className="ml-1 max-md:hidden">
          <AppNav currentPage={currentPage} />
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-2 md:gap-3">
          <StatusPill />
          <LanguageToggle compact className="max-md:hidden" />
        </div>
      </div>
    </header>
  )
}
