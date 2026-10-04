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
        state === "done" && "text-primary",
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
    <p className="flex flex-col items-center gap-1">
      {/* role="timer" is not live by default, so it is not read every tick. */}
      <span
        role="timer"
        className="font-heading text-5xl font-medium tracking-tight text-foreground tabular-nums"
      >
        {t.result.active.seconds(seconds)}
      </span>
      <span className="text-xs text-muted-foreground">
        {t.result.active.elapsed}
      </span>
    </p>
  )
}

interface ResultProgressProps {
  generation: Generation
  stage: ActiveStage
}

/**
 * Named stages and elapsed time only, centred in the canvas: no percentage
 * and no fake preview, because neither exists for a single image request.
 */
export function ResultProgress({ generation, stage }: ResultProgressProps) {
  const { t } = useLocale()
  const copy = t.result

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-7 p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <p className="font-heading text-sm font-medium">{copy.active.title}</p>
        <ElapsedTime key={generation.id} startedAt={generation.startedAt} />
      </div>
      <ol className="flex flex-col gap-2.5 text-left">
        {ACTIVE_STAGES.map((item) => {
          const state = stageState(item, stage)
          return (
            <li
              key={item}
              aria-current={state === "current" ? "step" : undefined}
              className={cn(
                "flex items-center gap-2.5 text-xs",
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
      <p className="max-w-xs text-xs/relaxed text-muted-foreground">
        {copy.active.note}
      </p>
    </div>
  )
}
