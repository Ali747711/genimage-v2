import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

interface AppTopbarProps {
  title: string
  context: string
}

export function AppTopbar({ title, context }: AppTopbarProps) {
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-2 md:h-12 md:px-4">
      {/* 44px tap target on touch layouts, compact on desktop. */}
      <SidebarTrigger className="size-11 md:size-7" />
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
