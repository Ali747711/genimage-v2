import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { DevFixtureSwitcher } from "@/components/result/dev-fixture-switcher"
import { ResultBody } from "@/components/result/result-body"
import {
  BusyNotice,
  NotConfiguredNotice,
} from "@/components/result/result-notices"
import { Badge } from "@/components/ui/badge"
import { isActiveStage } from "@/lib/generation/types"
import type { ResultView } from "@/lib/generation/view"
import type { Messages } from "@/lib/i18n"

/**
 * Polite announcement for progress and success. Failures and interruptions
 * announce themselves through role="alert" callouts instead.
 */
function announcement(view: ResultView, copy: Messages["result"]): string {
  if (view.kind === "completed") return copy.completed.announce
  if (view.kind === "active" && isActiveStage(view.generation.status)) {
    return `${copy.stages[view.generation.status]}…`
  }
  return ""
}

/** Result region: notices, the current state, and dev-only fixture tools. */
export function ResultPanel() {
  const { t } = useLocale()
  const copy = t.result
  const { generation } = useCreatePost()
  const { view } = generation
  // Anything shown here in fixture mode is sample content, so say so.
  const showFixtureLabel =
    generation.mode === "fixture" &&
    (view.kind !== "empty" ||
      generation.refusal !== null ||
      generation.readiness === "not_configured")

  return (
    <section
      aria-labelledby={FOCUS_IDS.resultHeading}
      className="flex min-w-0 flex-col gap-3"
    >
      <div className="flex min-h-5 flex-wrap items-center gap-2">
        <h2
          id={FOCUS_IDS.resultHeading}
          // Focus target after Generate; not a control, so no focus ring.
          tabIndex={-1}
          className="font-heading text-sm font-medium outline-none"
        >
          {copy.heading}
        </h2>
        {showFixtureLabel && (
          <Badge variant="outline">
            <HugeiconsIcon
              icon={InformationCircleIcon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
            {copy.fixtureBadge}
          </Badge>
        )}
      </div>
      {showFixtureLabel && (
        <p className="-mt-1 text-xs text-muted-foreground">
          {copy.fixtureFlow}
        </p>
      )}

      {generation.readiness === "not_configured" && <NotConfiguredNotice />}
      {generation.refusal === "busy" && <BusyNotice />}
      <ResultBody view={view} />

      <p role="status" className="sr-only">
        {announcement(view, copy)}
      </p>

      {import.meta.env.DEV && <DevFixtureSwitcher />}
    </section>
  )
}
