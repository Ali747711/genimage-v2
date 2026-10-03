import { useLocale } from "@/components/locale-provider"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface AppTopbarProps {
  title: string
  context: string
}

export function AppTopbar({ title, context }: AppTopbarProps) {
  const { t } = useLocale()

  return (
    // z-30: above Attachment's z-20 action row, below overlays (z-50).
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-2 md:h-12 md:px-4">
      {/* 44px tap target on touch layouts, compact on desktop. aria-label
          replaces the stock English sr-only name. */}
      <SidebarTrigger
        aria-label={t.shell.toggleSidebar}
        className="size-11 md:size-7"
      />
      <Separator orientation="vertical" className="my-auto h-4 max-md:hidden" />
      <div className="flex min-w-0 items-baseline gap-2">
        <h1 className="truncate font-heading text-sm font-medium">{title}</h1>
        <span className="truncate text-xs text-muted-foreground">
          {context}
        </span>
      </div>
    </header>
  )
}
