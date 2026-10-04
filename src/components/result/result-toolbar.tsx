import { RepeatIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { DownloadLink } from "@/components/result/result-artwork"
import { Button } from "@/components/ui/button"
import type { Generation } from "@/lib/generation/types"
import type { ResultView } from "@/lib/generation/view"
import type { Messages } from "@/lib/i18n"

const AGAIN_HINT_ID = "generate-again-hint"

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
    <p
      id={AGAIN_HINT_ID}
      className="text-[0.6875rem]/snug text-muted-foreground lg:text-right"
    >
      {generation.mode === "fixture"
        ? copy.generateAnotherFixtureHint
        : copy.generateAnotherHint}
    </p>
  )
}

interface ToolbarModel {
  /** The poster Download saves: the result, or the kept previous success. */
  downloadable: Generation | null
  againLabel: string | null
}

function toolbarModel(
  view: ResultView,
  copy: Messages["result"]
): ToolbarModel {
  switch (view.kind) {
    case "completed":
      return {
        downloadable: view.generation,
        againLabel: copy.completed.generateAnother,
      }
    case "failed":
      return { downloadable: view.previous, againLabel: copy.failed.tryAgain }
    case "interrupted":
      return {
        downloadable: view.previous,
        againLabel: copy.completed.generateAnother,
      }
    case "active":
    case "empty":
      return { downloadable: null, againLabel: null }
  }
}

/**
 * Result actions in the page header. Download never calls the provider;
 * Generate another / Try again is always a new paid request, said so by the
 * hint under the buttons.
 */
export function ResultToolbar() {
  const { t } = useLocale()
  const { generation } = useCreatePost()
  const { downloadable, againLabel } = toolbarModel(generation.view, t.result)
  const output = downloadable?.output ?? null
  if (!output && !againLabel) return null

  return (
    <div className="flex max-w-full flex-col gap-1.5 lg:shrink-0 lg:items-end">
      <div className="flex flex-wrap items-center gap-2">
        {output && <DownloadLink output={output} />}
        {againLabel && <GenerateAgainButton label={againLabel} />}
      </div>
      {againLabel && <GenerateAgainHint />}
    </div>
  )
}
