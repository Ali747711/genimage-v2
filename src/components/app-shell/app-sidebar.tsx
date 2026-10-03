import { AiImageIcon, Plug01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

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
import { pageHref, type PageId } from "@/lib/pages"
import { strings } from "@/lib/strings"

import { NAV_ITEMS } from "./nav-items"

interface AppSidebarProps {
  currentPage: PageId
}

export function AppSidebar({ currentPage }: AppSidebarProps) {
  const { setOpenMobile } = useSidebar()

  return (
    <Sidebar>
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
          {strings.app.name}
        </span>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pt-2">
          <nav aria-label={strings.nav.label}>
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
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-4 py-3">
        <div className="flex items-start gap-2 text-xs/relaxed">
          <HugeiconsIcon
            icon={Plug01Icon}
            size={14}
            strokeWidth={2}
            aria-hidden
            className="mt-0.5 shrink-0 text-muted-foreground"
          />
          <p className="flex min-w-0 flex-col">
            <span className="font-medium">{strings.status.mode}</span>
            <span className="text-muted-foreground">
              {strings.status.detail}
            </span>
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
