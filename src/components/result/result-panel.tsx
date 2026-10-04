import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import {
  ConnectionLostNotice,
  RejectedNotice,
  UnconfirmedNotice,
  UnreachableNotice,
} from "@/components/result/connection-notices"
import { ResultBody } from "@/components/result/result-body"
import {
  BusyNotice,
  NotConfiguredNotice,
} from "@/components/result/result-notices"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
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

/** Placeholder while the first config/latest read is in flight. */
function LoadingResult() {
  const { t } = useLocale()
  return (
    <div className="flex w-full max-w-md flex-col self-center">
      <Skeleton className="aspect-[4/5] w-full max-sm:aspect-auto max-sm:h-40" />
      <p role="status" className="sr-only">
        {t.result.loading}
      </p>
    </div>
  )
}

/** Connection, configuration and last-submit notices above the result. */
function ResultNotices() {
  const { generation } = useCreatePost()
  const { connection, notice } = generation
  return (
    <>
      {connection === "unreachable" && <UnreachableNotice />}
      {connection === "lost" && <ConnectionLostNotice />}
      {generation.readiness === "not_configured" && <NotConfiguredNotice />}
      {notice?.kind === "busy" && <BusyNotice />}
      {notice?.kind === "unconfirmed" && <UnconfirmedNotice />}
      {notice?.kind === "rejected" && <RejectedNotice notice={notice} />}
    </>
  )
}

/** Result region: notices and the current state of the latest request. */
export function ResultPanel() {
  const { t } = useLocale()
  const copy = t.result
  const { generation } = useCreatePost()
  const { view } = generation
  // In fixture mode everything shown here is a labeled local test.
  const showFixtureLabel = generation.mode === "fixture"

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

      <ResultNotices />
      {generation.connection === "loading" ? (
        <LoadingResult />
      ) : (
        <ResultBody view={view} />
      )}

      <p role="status" className="sr-only">
        {announcement(view, copy)}
      </p>
    </section>
  )
}
