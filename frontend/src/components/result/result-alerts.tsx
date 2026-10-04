import { useCreatePost } from "@/components/create-post/create-post-provider"
import {
  ConnectionLostNotice,
  RejectedNotice,
  UnconfirmedNotice,
  UnreachableNotice,
} from "@/components/result/connection-notices"
import {
  BusyNotice,
  FailedNotice,
  InterruptedNotice,
  NotConfiguredNotice,
} from "@/components/result/result-notices"
import type { ResultView } from "@/lib/generation/view"
import { cn } from "@/lib/utils"

/** The latest request's own outcome, when it did not complete. */
function OutcomeNotice({ view }: { view: ResultView }) {
  if (view.kind !== "failed" && view.kind !== "interrupted") return null
  const failure =
    view.generation.status === "failed" ? view.generation.error : null
  return failure ? <FailedNotice failure={failure} /> : <InterruptedNotice />
}

/**
 * Every connection, configuration, last-submit and outcome notice, stacked
 * above the canvas so the frame itself stays calm.
 */
export function ResultAlerts({ className }: { className?: string }) {
  const { generation } = useCreatePost()
  const { connection, notice, view } = generation

  return (
    <div className={cn("flex flex-col gap-2 empty:hidden", className)}>
      {connection === "unreachable" && <UnreachableNotice />}
      {connection === "lost" && <ConnectionLostNotice />}
      {generation.readiness === "not_configured" && <NotConfiguredNotice />}
      {notice?.kind === "busy" && <BusyNotice />}
      {notice?.kind === "unconfirmed" && <UnconfirmedNotice />}
      {notice?.kind === "rejected" && <RejectedNotice notice={notice} />}
      <OutcomeNotice view={view} />
    </div>
  )
}
