import { Image02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { ResultAlerts } from "@/components/result/result-alerts"
import { ResultArtwork } from "@/components/result/result-artwork"
import { ResultProgress } from "@/components/result/result-progress"
import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import {
  isActiveStage,
  type Generation,
  type GenerationOutput,
} from "@/lib/generation/types"
import type { ResultView } from "@/lib/generation/view"

/**
 * Below lg the frame is capped at 28rem; at lg+ its width is derived from
 * the viewport height so the page header, the whole 4:5 frame, its caption
 * and the composer (label row + pill) all fit above the fold on a fresh
 * load. The 27.5rem reserve is the measured worst case (ru, 1280×800): top
 * bar 56 + header 119 + stage padding 16 + eyebrow 25 + caption 26 + gap 16
 * + label row 24 + pill 145 (two-line placeholder) + margin.
 */
const CANVAS_WIDTH =
  "w-full max-w-md lg:max-w-[min(100%,34rem,calc((100svh_-_27.5rem)_*_0.8))]"

const PREVIOUS_HEADING_ID = "previous-result-heading"

function EmptyCanvas() {
  const { t } = useLocale()
  return (
    <Empty className="h-full rounded-none border-0 bg-transparent">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon icon={Image02Icon} strokeWidth={2} aria-hidden />
        </EmptyMedia>
        <EmptyTitle>
          <h3>{t.result.empty.title}</h3>
        </EmptyTitle>
        <EmptyDescription>{t.result.empty.description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

/** Placeholder while the first config/latest read is in flight. */
function LoadingCanvas() {
  const { t } = useLocale()
  return (
    <>
      <Skeleton className="h-full w-full rounded-none" />
      <p role="status" className="sr-only">
        {t.result.loading}
      </p>
    </>
  )
}

interface PreviousArtworkProps {
  generation: Generation
  output: GenerationOutput
}

/**
 * After a failure or interruption the last good poster stays in the frame,
 * labeled, so a failed request never replaces it with an empty preview.
 */
function PreviousArtwork({ generation, output }: PreviousArtworkProps) {
  const { t } = useLocale()
  return (
    <section
      aria-labelledby={PREVIOUS_HEADING_ID}
      className="relative h-full w-full"
    >
      <ResultArtwork generation={generation} output={output} />
      <h3 id={PREVIOUS_HEADING_ID} className="absolute top-2 left-2">
        <Badge variant="secondary">{t.result.previous.title}</Badge>
      </h3>
    </section>
  )
}

function CanvasBody({ view }: { view: ResultView }) {
  switch (view.kind) {
    case "empty":
      return <EmptyCanvas />
    case "active":
      return isActiveStage(view.generation.status) ? (
        <ResultProgress
          generation={view.generation}
          stage={view.generation.status}
        />
      ) : null
    case "completed":
      return view.generation.output ? (
        <ResultArtwork
          generation={view.generation}
          output={view.generation.output}
        />
      ) : (
        <EmptyCanvas />
      )
    case "failed":
    case "interrupted":
      return view.previous?.output ? (
        <PreviousArtwork
          generation={view.previous}
          output={view.previous.output}
        />
      ) : (
        <EmptyCanvas />
      )
  }
}

/**
 * The 4:5 result frame: one calm surface that shows every state. The
 * heading, alerts and captions span the stage column (so captions stay on
 * one line); only the frame takes the viewport-derived width.
 */
export function ResultCanvas() {
  const { t } = useLocale()
  const copy = t.result
  const { generation } = useCreatePost()
  const { view, connection } = generation
  const shown =
    view.kind === "completed"
      ? view.generation
      : view.kind === "failed" || view.kind === "interrupted"
        ? view.previous
        : null
  const keptPrevious = view.kind !== "completed" && shown?.output ? shown : null

  return (
    <section
      aria-labelledby={FOCUS_IDS.resultHeading}
      className="flex w-full max-w-3xl flex-col items-center gap-2"
    >
      <h2
        id={FOCUS_IDS.resultHeading}
        // Focus target after Generate; not a control, so no focus ring.
        tabIndex={-1}
        className="self-start px-1 text-[0.6875rem] font-medium tracking-wider text-muted-foreground uppercase outline-none"
      >
        {copy.heading}
      </h2>

      {/* Between the heading and the frame on purpose: Generate scrolls the
          heading to the top, so a failure that arrives later must appear
          below it, where the eye is, never above the fold. */}
      <ResultAlerts className="w-full" />

      <div className={CANVAS_WIDTH}>
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border bg-muted/40 shadow-xs">
          {connection === "loading" ? (
            <LoadingCanvas />
          ) : (
            <CanvasBody view={view} />
          )}
        </div>
      </div>

      {shown?.source === "fixture" && (
        <p className="w-full px-1 text-center text-[0.6875rem]/relaxed text-muted-foreground">
          <span className="font-medium text-foreground">
            {copy.fixtureCaptionLead}
          </span>{" "}
          {copy.fixtureCaption}
        </p>
      )}
      {keptPrevious && (
        <p className="w-full px-1 text-center text-xs text-muted-foreground">
          {copy.previous.note}
        </p>
      )}
    </section>
  )
}
