import { AiImageIcon, Plug01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { GenerationController } from "@/hooks/use-generation"
import {
  HTML_LANG,
  isLocale,
  LOCALE_AUTONYMS,
  LOCALES,
  type Messages,
} from "@/lib/i18n"
import { pageHref, type PageId } from "@/lib/pages"

import { NAV_ITEMS } from "./nav-items"

const LANGUAGE_LABEL_ID = "ui-language-label"

type StatusCopy = Messages["status"]

/** Title and detail for the current server state, most urgent first. */
function statusLines(
  generation: GenerationController,
  copy: StatusCopy
): [string, string] {
  const { connection } = generation
  if (connection === "loading") return [copy.connecting, copy.connectingDetail]
  if (connection === "unreachable") {
    return [copy.unreachable, copy.unreachableDetail]
  }
  if (connection === "lost") return [copy.lost, copy.lostDetail]
  if (generation.readiness === "not_configured") {
    return [copy.notConfigured, copy.notConfiguredDetail]
  }
  return generation.mode === "fixture"
    ? [copy.previewMode, copy.previewDetail]
    : [copy.ready, copy.readyDetail]
}

/**
 * Server readiness and mode in words, from `/api/config`. Fixture mode is
 * never shown as "ready", and the mode line is always visible once known.
 */
function ReadinessStatus() {
  const { t } = useLocale()
  const { generation } = useCreatePost()
  const [title, detail] = statusLines(generation, t.status)

  return (
    <div className="flex items-start gap-2 text-xs/relaxed">
      <HugeiconsIcon
        icon={Plug01Icon}
        size={14}
        strokeWidth={2}
        aria-hidden
        className="mt-0.5 shrink-0 text-muted-foreground"
      />
      <p className="flex min-w-0 flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground">{detail}</span>
        {generation.mode && (
          <span className="text-muted-foreground">
            {t.status.mode(t.status.modes[generation.mode])}
          </span>
        )}
      </p>
    </div>
  )
}

/** UI language only; the poster language is chosen in the form. */
function LanguageSwitch() {
  const { t, locale, setLocale } = useLocale()

  return (
    <div className="flex flex-col gap-1.5">
      <span
        id={LANGUAGE_LABEL_ID}
        className="text-[0.625rem] font-medium text-muted-foreground"
      >
        {t.status.language}
      </span>
      <ToggleGroup
        aria-labelledby={LANGUAGE_LABEL_ID}
        variant="outline"
        size="sm"
        spacing={0}
        value={[locale]}
        // Pressing the active language reports an empty array; keep it.
        onValueChange={(next) => {
          const chosen = next.find(isLocale)
          if (chosen) setLocale(chosen)
        }}
        className="w-full"
      >
        {LOCALES.map((item) => (
          <ToggleGroupItem
            key={item}
            value={item}
            lang={HTML_LANG[item]}
            className="flex-1 max-md:h-11 max-md:text-xs"
          >
            {item === locale && (
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2}
                data-icon="inline-start"
                aria-hidden
              />
            )}
            {LOCALE_AUTONYMS[item]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

interface AppSidebarProps {
  currentPage: PageId
}

export function AppSidebar({ currentPage }: AppSidebarProps) {
  const { t } = useLocale()
  const { setOpenMobile } = useSidebar()

  return (
    <Sidebar
      mobileTitle={t.shell.sheetTitle}
      mobileDescription={t.shell.sheetDescription}
    >
      <SidebarHeader className="h-12 flex-row items-center gap-2 px-4 max-md:h-14">
        <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <HugeiconsIcon
            icon={AiImageIcon}
            size={14}
            strokeWidth={2}
            aria-hidden
          />
        </span>
        <span className="font-heading text-sm font-semibold tracking-tight">
          {t.app.name}
        </span>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pt-2">
          <nav aria-label={t.shell.navLabel}>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === currentPage
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      aria-current={isActive ? "page" : undefined}
                      // Inactive items are muted so the active one reads
                      // clearly; ≥44px tap targets inside the mobile sheet.
                      className="text-muted-foreground max-md:h-11 max-md:text-sm"
                      render={<a href={pageHref(item.id)} />}
                      onClick={() => setOpenMobile(false)}
                    >
                      <HugeiconsIcon
                        icon={item.icon}
                        strokeWidth={2}
                        aria-hidden
                      />
                      <span>{t.shell[item.labelKey]}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-3 border-t border-sidebar-border px-4 py-3">
        <ReadinessStatus />
        <LanguageSwitch />
      </SidebarFooter>
    </Sidebar>
  )
}
