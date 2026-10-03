import { useEffect, useRef, useState } from "react"
import {
  ArrowDown01Icon,
  Copy01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

type CopyState = "idle" | "copied" | "failed"

const COPIED_RESET_MS = 2000

function useCopyText(text: string) {
  const [state, setState] = useState<CopyState>("idle")
  const resetRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(resetRef.current), [])

  const copy = async () => {
    window.clearTimeout(resetRef.current)
    try {
      await navigator.clipboard.writeText(text)
      setState("copied")
      resetRef.current = window.setTimeout(
        () => setState("idle"),
        COPIED_RESET_MS
      )
    } catch {
      // Clipboard can be blocked (permissions, insecure context); the text
      // stays selectable, and the message says so.
      setState("failed")
    }
  }

  return { state, copy }
}

/**
 * The final assembled prompt as a collapsed, read-only advanced detail with
 * Copy. Never editable: changes need a fresh generation.
 */
export function ResultPrompt({ prompt }: { prompt: string }) {
  const { t } = useLocale()
  const copy = t.result.prompt
  const { state, copy: copyPrompt } = useCopyText(prompt)

  return (
    <Collapsible className="rounded-lg border">
      <CollapsibleTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            className="group/trigger w-full justify-between rounded-lg max-md:h-11"
          />
        }
      >
        {copy.toggle}
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          strokeWidth={2}
          data-icon="inline-end"
          aria-hidden
          className="transition-transform group-data-[panel-open]/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="flex flex-col gap-2 border-t p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {copy.readOnly}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="max-md:h-11"
              onClick={copyPrompt}
            >
              <HugeiconsIcon
                icon={state === "copied" ? Tick02Icon : Copy01Icon}
                strokeWidth={2}
                data-icon="inline-start"
                aria-hidden
              />
              {state === "copied" ? copy.copied : copy.copy}
            </Button>
          </div>
          <pre
            // A labeled, focusable region so keyboard users can scroll it.
            role="region"
            tabIndex={0}
            aria-label={copy.toggle}
            className="max-h-64 overflow-auto rounded-md bg-muted/60 p-3 font-mono text-[0.6875rem]/relaxed break-words whitespace-pre-wrap outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {prompt}
          </pre>
          {state === "failed" && (
            <p aria-hidden className="text-xs text-destructive">
              {copy.copyFailed}
            </p>
          )}
          <p role="status" className="sr-only">
            {state === "copied"
              ? copy.copied
              : state === "failed"
                ? copy.copyFailed
                : ""}
          </p>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
