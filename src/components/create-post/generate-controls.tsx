import { InformationCircleIcon, SparklesIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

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

/**
 * Generate plus the paid-API notice (no confirmation modal, PRD §5.2). The
 * button stays focusable while disabled so a keyboard user's focus is not
 * dropped to the page when a run starts.
 */
export function GenerateControls() {
  const { t } = useLocale()
  const copy = t.form
  const { generation, submit } = useCreatePost()
  const invalidCount = useInvalidCount()
  const notConfigured = generation.readiness === "not_configured"
  const summary = invalidCount > 0 ? copy.errors.summary(invalidCount) : ""

  const contextNote = notConfigured
    ? copy.notConfiguredHint
    : generation.isActive
      ? copy.activeHint
      : generation.mode === "fixture"
        ? copy.fixtureNotice
        : null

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
        disabled={generation.isActive || notConfigured}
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
          <span>{copy.paidNotice}</span>
          {contextNote && (
            <span className="font-medium text-foreground">{contextNote}</span>
          )}
        </p>
      </div>
    </div>
  )
}
