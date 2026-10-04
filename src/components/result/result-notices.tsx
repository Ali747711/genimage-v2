import {
  AlertCircleIcon,
  Clock01Icon,
  PlugSocketIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { DownloadLink, ResultArtwork } from "@/components/result/result-artwork"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { Generation, GenerationFailure } from "@/lib/generation/types"

/**
 * Failure facts in plain words: which stage failed, whether the provider's
 * outcome is unknown, and whether this attempt may already be charged.
 */
export function FailedNotice({ failure }: { failure: GenerationFailure }) {
  const { t } = useLocale()
  const copy = t.result.failed

  return (
    <Alert variant="destructive" role="alert">
      <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title(t.result.stageNames[failure.stage])}</AlertTitle>
      {/* The stock body is destructive/90 (below 4.5:1 on white); plain
          foreground text keeps the explanation readable. */}
      <AlertDescription className="flex flex-col gap-1 text-foreground!">
        <span>{copy.kinds[failure.kind]}</span>
        <span>
          {failure.outcomeUnknown ? copy.outcomeUnknown : copy.outcomeKnown}
        </span>
        <span>
          {failure.mayChargeAgain ? copy.mayChargeAgain : copy.noExtraCharge}
        </span>
      </AlertDescription>
    </Alert>
  )
}

export function InterruptedNotice() {
  const { t } = useLocale()
  const copy = t.result.interrupted
  return (
    <Alert role="alert">
      <HugeiconsIcon icon={Clock01Icon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription>{copy.body}</AlertDescription>
    </Alert>
  )
}

export function BusyNotice() {
  const { t } = useLocale()
  const copy = t.result.busy
  return (
    <Alert role="alert">
      <HugeiconsIcon icon={Clock01Icon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription>{copy.body}</AlertDescription>
    </Alert>
  )
}

/** Persistent configuration state, so it is a polite status, not an alert. */
export function NotConfiguredNotice() {
  const { t } = useLocale()
  const copy = t.result.notConfigured
  return (
    <Alert role="status">
      <HugeiconsIcon icon={PlugSocketIcon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription>{copy.body}</AlertDescription>
    </Alert>
  )
}

/**
 * The last successful poster as a compact card while a new request runs:
 * still visible and downloadable (PRD §5.3) without competing with the
 * progress in the canvas.
 */
export function PreviousResult({ generation }: { generation: Generation }) {
  const { t } = useLocale()
  const { output } = generation
  if (!output) return null

  return (
    <section
      aria-labelledby="previous-result-heading"
      className="flex items-center gap-4 rounded-xl border bg-card p-3"
    >
      <div className="w-20 shrink-0 sm:w-24">
        <ResultArtwork generation={generation} output={output} variant="compact" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 id="previous-result-heading" className="text-xs font-medium">
            {t.result.previous.title}
          </h3>
          <p className="text-xs text-muted-foreground">
            {t.result.previous.note}
          </p>
        </div>
        <DownloadLink output={output} />
      </div>
    </section>
  )
}
