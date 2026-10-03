import type { CSSProperties, ReactNode } from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import type { PageId } from "@/lib/pages"

import { AppSidebar } from "./app-sidebar"
import { AppTopbar } from "./app-topbar"

// ~220px desktop sidebar; the mobile sheet keeps the component's own width.
const SHELL_STYLE = { "--sidebar-width": "13.75rem" } as CSSProperties

interface AppShellProps {
  currentPage: PageId
  title: string
  context: string
  children: ReactNode
}

export function AppShell({
  currentPage,
  title,
  context,
  children,
}: AppShellProps) {
  return (
    <SidebarProvider style={SHELL_STYLE}>
      <AppSidebar currentPage={currentPage} />
      {/*
        Plain wrapper instead of SidebarInset (which renders <main>) so the
        top bar can be a real <header> landmark beside <main>, not inside it.
      */}
      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <AppTopbar title={title} context={context} />
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </SidebarProvider>
  )
}
