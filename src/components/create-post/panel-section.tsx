import type { ReactNode } from "react"
import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  usePanelState,
  type PanelSection as PanelSectionId,
} from "@/components/create-post/panel-state"
import { useLocale } from "@/components/locale-provider"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

interface PanelSectionProps {
  id: PanelSectionId
  number: number
  title: string
  note: string
  /** Short state shown in the header, e.g. the chosen file name. */
  summary?: string | null
  complete?: boolean
  busy?: boolean
  /** After a Generate attempt found this section incomplete. */
  invalid?: boolean
  children?: ReactNode
}

/**
 * One collapsible group of the input panel, like a filter group: a numbered
 * header that doubles as the toggle, with a one-line summary once filled.
 * The content stays mounted while collapsed so file pickers keep working
 * and programmatic focus can open the section first.
 */
export function PanelSection({
  id,
  number,
  title,
  note,
  summary = null,
  complete = false,
  busy = false,
  invalid = false,
  children,
}: PanelSectionProps) {
  const { t } = useLocale()
  const { open, setOpen } = usePanelState()
  const panelId = `panel-${id}-content`

  return (
    <Collapsible
      open={open[id]}
      onOpenChange={(next) => setOpen(id, next)}
      className="flex flex-col"
    >
      {/* h3: the panel's own heading is the h2, the page title the h1. */}
      <h3 className="m-0">
        <CollapsibleTrigger
          aria-controls={panelId}
          className="group/trigger flex min-h-11 w-full items-center gap-2.5 px-4 py-2 text-left transition-colors outline-none hover:bg-muted/60 lg:min-h-10"
        >
          <span
            aria-hidden
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded-full border text-[0.625rem] font-medium tabular-nums",
              complete && "border-primary bg-primary text-primary-foreground",
              invalid && "border-destructive text-destructive"
            )}
          >
            {busy ? (
              <Spinner role="presentation" aria-hidden className="size-3" />
            ) : complete ? (
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2.5}
                className="size-3"
              />
            ) : (
              number
            )}
          </span>
          <span className="sr-only">{t.form.stepLabel(number)} </span>
          <span className="shrink-0 text-sm font-medium">{title}</span>
          {summary && (
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-right text-xs text-muted-foreground",
                invalid && "text-destructive"
              )}
            >
              {summary}
            </span>
          )}
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            strokeWidth={2}
            aria-hidden
            className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform group-data-[panel-open]/trigger:rotate-180"
          />
        </CollapsibleTrigger>
      </h3>

      <CollapsibleContent
        id={panelId}
        keepMounted
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0"
      >
        <div className="flex flex-col gap-3 px-4 pt-0.5 pb-5">
          <p className="text-xs/relaxed text-muted-foreground">{note}</p>
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
