import { CheckmarkCircle02Icon, CircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { Spinner } from "@/components/ui/spinner"
import { useElapsedSeconds } from "@/hooks/use-elapsed-seconds"
import {
  ACTIVE_STAGES,
  type ActiveStage,
  type Generation,
} from "@/lib/generation/types"
import { cn } from "@/lib/utils"

type StageState = "done" | "current" | "pending"

function stageState(stage: ActiveStage, current: ActiveStage): StageState {
  const index = ACTIVE_STAGES.indexOf(stage)
  const currentIndex = ACTIVE_STAGES.indexOf(current)
  if (index < currentIndex) return "done"
  return index === currentIndex ? "current" : "pending"
}

function StageIcon({ state }: { state: StageState }) {
  if (state === "current") {
    return (
      <Spinner role="presentation" aria-hidden className="size-4 shrink-0" />
    )
  }
  return (
    <HugeiconsIcon
      icon={state === "done" ? CheckmarkCircle02Icon : CircleIcon}
      strokeWidth={2}
      aria-hidden
      className={cn(
        "size-4 shrink-0",
        state === "pending" && "text-muted-foreground/60"
      )}
    />
  )
}

/** Real elapsed time from the request's server start, ticking each second. */
function ElapsedTime({ startedAt }: { startedAt: string }) {
  const { t } = useLocale()
  const seconds = useElapsedSeconds(startedAt)
  return (
    <p className="flex items-baseline gap-2 text-xs text-muted-foreground">
      {t.result.active.elapsed}
      {/* role="timer" is not live by default, so it is not read every tick. */}
      <span
        role="timer"
        className="font-heading text-lg font-medium text-foreground tabular-nums"
      >
        {t.result.active.seconds(seconds)}
      </span>
    </p>
  )
}

interface ResultProgressProps {
  generation: Generation
  stage: ActiveStage
}

/**
 * Named stages and elapsed time only: no percentage and no fake preview,
 * because neither exists for a single image request.
 */
export function ResultProgress({ generation, stage }: ResultProgressProps) {
  const { t } = useLocale()
  const copy = t.result

  return (
    <div className="flex w-full max-w-md flex-col justify-center gap-6 self-center rounded-lg border border-dashed bg-muted/30 p-6 sm:aspect-[4/5]">
      <div className="flex flex-col gap-1">
        <p className="font-heading text-sm font-medium">{copy.active.title}</p>
        <ElapsedTime key={generation.id} startedAt={generation.startedAt} />
      </div>
      <ol className="flex flex-col gap-3">
        {ACTIVE_STAGES.map((item) => {
          const state = stageState(item, stage)
          return (
            <li
              key={item}
              aria-current={state === "current" ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 text-xs",
                state === "current" && "font-medium",
                state === "pending" && "text-muted-foreground"
              )}
            >
              <StageIcon state={state} />
              <span>{copy.stages[item]}</span>
              <span className="sr-only">({copy.stageState[state]})</span>
            </li>
          )
        })}
      </ol>
      <p className="text-xs/relaxed text-muted-foreground">
        {copy.active.note}
      </p>
    </div>
  )
}
