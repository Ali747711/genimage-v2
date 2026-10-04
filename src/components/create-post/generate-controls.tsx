import { InformationCircleIcon, SparklesIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { Messages } from "@/lib/i18n"

const NOTICE_ID = "generate-notice"

/** Invalid steps after a Generate attempt: missing images plus field errors. */
function useInvalidCount(): number {
  const { product, inspiration, brief, submitAttempted } = useCreatePost()
  if (!submitAttempted) return 0
  const missingImages =
    Number(product.upload === null) + Number(inspiration.selection === null)
  const fieldErrors = Object.values(brief.errors).filter(Boolean).length
  return missingImages + fieldErrors
}

/** Why Generate is unavailable right now, if it is. */
function useContextNote(copy: Messages["form"]): string | null {
  const { generation, isUploading } = useCreatePost()
  if (generation.connection === "loading") return copy.connectingHint
  if (generation.connection === "unreachable") return copy.unreachableHint
  if (generation.readiness === "not_configured") return copy.notConfiguredHint
  if (generation.blockedByUnconfirmed) return copy.unconfirmedHint
  if (generation.isActive) return copy.activeHint
  return isUploading ? copy.uploadingHint : null
}

/**
 * Generate plus the cost notice (no confirmation modal, PRD §5.2): real mode
 * says each click is a new paid OpenAI request, fixture mode that it is a
 * free local test. The button stays focusable while disabled so a keyboard
 * user's focus is not dropped to the page when a run starts.
 */
export function GenerateControls() {
  const { t } = useLocale()
  const copy = t.form
  const { generation, canSubmit, submit } = useCreatePost()
  const invalidCount = useInvalidCount()
  const summary = invalidCount > 0 ? copy.errors.summary(invalidCount) : ""
  const contextNote = useContextNote(copy)
  const costNotice =
    generation.mode === "fixture" ? copy.fixtureNotice : copy.paidNotice

  return (
    <div className="flex w-full flex-col gap-3">
      {/* Always-mounted live region (sr-only adds no gap); the visible copy
          is aria-hidden so it is not read twice. */}
      <p role="status" className="sr-only">
        {summary}
      </p>
      {summary && (
        <p aria-hidden className="text-xs/relaxed font-medium text-destructive">
          {summary}
        </p>
      )}
      <Button
        size="lg"
        className="h-10 text-sm aria-disabled:opacity-50 max-md:h-11"
        disabled={!canSubmit}
        focusableWhenDisabled
        aria-describedby={NOTICE_ID}
        onClick={submit}
      >
        {generation.isActive ? (
          <Spinner data-icon="inline-start" role="presentation" aria-hidden />
        ) : (
          <HugeiconsIcon
            icon={SparklesIcon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
        )}
        {generation.isActive ? copy.generating : copy.generate}
      </Button>
      <div
        id={NOTICE_ID}
        className="flex gap-2 text-xs/relaxed text-muted-foreground"
      >
        <HugeiconsIcon
          icon={InformationCircleIcon}
          strokeWidth={2}
          aria-hidden
          className="mt-0.5 size-3.5 shrink-0"
        />
        <p className="flex flex-col gap-1">
          <span>{costNotice}</span>
          {contextNote && (
            <span className="font-medium text-foreground">{contextNote}</span>
          )}
        </p>
      </div>
    </div>
  )
}
