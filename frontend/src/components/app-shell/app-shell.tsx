import type { ReactNode } from "react"

import type { PageId } from "@/lib/pages"

import { AppTopbar } from "./app-topbar"

interface AppShellProps {
  currentPage: PageId
  children: ReactNode
}

/** Top app bar over a full-width page; the page owns its own columns. */
export function AppShell({ currentPage, children }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <AppTopbar currentPage={currentPage} />
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  )
}
