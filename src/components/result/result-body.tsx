import { Image02Icon, RepeatIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { DownloadLink, ResultArtwork } from "@/components/result/result-artwork"
import { ResultMeta } from "@/components/result/result-meta"
import { ResultNotes } from "@/components/result/result-notes"
import {
  FailedNotice,
  InterruptedNotice,
  PreviousResult,
} from "@/components/result/result-notices"
import { ResultProgress } from "@/components/result/result-progress"
import { ResultPrompt } from "@/components/result/result-prompt"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { isActiveStage, type Generation } from "@/lib/generation/types"
import type { ResultView } from "@/lib/generation/view"

const AGAIN_HINT_ID = "generate-again-hint"

function EmptyResult() {
  const { t } = useLocale()
  return (
    // A 4:5 frame shows where the poster will appear; on phones a compact
    // box avoids a screen of empty space under the form.
    <Empty className="w-full max-w-md flex-none self-center border bg-muted/30 max-sm:py-10 sm:aspect-[4/5]">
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

/** "Generate another" / "Try again": a new request (new key), current inputs. */
function GenerateAgainButton({ label }: { label: string }) {
  const { canSubmit, submit } = useCreatePost()
  return (
    <Button
      variant="outline"
      size="lg"
      className="aria-disabled:opacity-50 max-md:h-11"
      disabled={!canSubmit}
      focusableWhenDisabled
      aria-describedby={AGAIN_HINT_ID}
      onClick={submit}
    >
      <HugeiconsIcon
        icon={RepeatIcon}
        strokeWidth={2}
        data-icon="inline-start"
        aria-hidden
      />
      {label}
    </Button>
  )
}

/** Visible cost reminder that also describes the button above. */
function GenerateAgainHint() {
  const { t } = useLocale()
  const { generation } = useCreatePost()
  const copy = t.result.completed
  return (
    <p id={AGAIN_HINT_ID} className="text-xs text-muted-foreground">
      {generation.mode === "fixture"
        ? copy.generateAnotherFixtureHint
        : copy.generateAnotherHint}
    </p>
  )
}

/** Advisory notes, then the read-only prompt, when the request has them. */
function ResultDetails({ generation }: { generation: Generation }) {
  return (
    <>
      <ResultNotes generation={generation} />
      {generation.prompt && <ResultPrompt prompt={generation.prompt} />}
    </>
  )
}

function CompletedResult({ generation }: { generation: Generation }) {
  const { t } = useLocale()
  if (!generation.output) return null
  return (
    <div className="flex flex-col gap-3">
      <ResultArtwork generation={generation} output={generation.output} />
      {/* Secondary actions: outline buttons, so the artwork leads. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap gap-2">
          <DownloadLink output={generation.output} />
          <GenerateAgainButton label={t.result.completed.generateAnother} />
        </div>
        <ResultMeta generation={generation} />
      </div>
      <GenerateAgainHint />
      <ResultDetails generation={generation} />
    </div>
  )
}

interface StoppedResultProps {
  generation: Generation
  previous: Generation | null
}

function StoppedResult({ generation, previous }: StoppedResultProps) {
  const { t } = useLocale()
  const failure = generation.status === "failed" ? generation.error : null
  return (
    <div className="flex flex-col gap-3">
      {failure ? <FailedNotice failure={failure} /> : <InterruptedNotice />}
      <div className="flex flex-col items-start gap-2">
        <GenerateAgainButton
          label={
            failure
              ? t.result.failed.tryAgain
              : t.result.completed.generateAnother
          }
        />
        <GenerateAgainHint />
      </div>
      {/* This request's notes and prompt come first, directly under its
          notice, so they never read as belonging to the previous image. */}
      <ResultDetails generation={generation} />
      {/* A failure never replaces the last good poster with an empty frame. */}
      {previous && <PreviousResult generation={previous} />}
    </div>
  )
}

export function ResultBody({ view }: { view: ResultView }) {
  switch (view.kind) {
    case "empty":
      return <EmptyResult />
    case "active":
      return (
        <div className="flex flex-col gap-3">
          {isActiveStage(view.generation.status) && (
            <ResultProgress
              generation={view.generation}
              stage={view.generation.status}
            />
          )}
          {view.previous && <PreviousResult generation={view.previous} />}
        </div>
      )
    case "completed":
      return <CompletedResult generation={view.generation} />
    case "failed":
    case "interrupted":
      return (
        <StoppedResult generation={view.generation} previous={view.previous} />
      )
  }
}
