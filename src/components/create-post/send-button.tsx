import { ArrowUp02Icon, InformationCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { Messages } from "@/lib/i18n"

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
 * The round send button is the only Generate action (no confirmation modal,
 * PRD §5.2). It stays focusable while disabled so a keyboard user's focus is
 * not dropped to the page when a run starts; the double-click and in-flight
 * guards live in the generation hook.
 */
export function SendButton({ describedBy }: { describedBy: string }) {
  const { t } = useLocale()
  const { generation, canSubmit, submit } = useCreatePost()
  const label = generation.isActive ? t.form.generating : t.form.generate

  return (
    <Button
      size="icon"
      className="size-10 shrink-0 rounded-full aria-disabled:opacity-40 max-md:size-11 [&_svg:not([class*='size-'])]:size-5"
      disabled={!canSubmit}
      focusableWhenDisabled
      aria-label={label}
      aria-describedby={describedBy}
      onClick={submit}
    >
      {generation.isActive ? (
        <Spinner role="presentation" aria-hidden className="size-5" />
      ) : (
        <HugeiconsIcon icon={ArrowUp02Icon} strokeWidth={2.5} aria-hidden />
      )}
    </Button>
  )
}

/**
 * The cost notice next to the send button: real mode says each send is a
 * new paid OpenAI request, fixture mode that it is a free local test. A
 * second line explains why sending is unavailable, when it is.
 */
export function ComposerNotice({ id }: { id: string }) {
  const { t } = useLocale()
  const copy = t.form
  const { generation } = useCreatePost()
  const contextNote = useContextNote(copy)
  const costNotice =
    generation.mode === "fixture" ? copy.fixtureNotice : copy.paidNotice

  return (
    <div
      id={id}
      className="flex min-w-0 flex-1 gap-1.5 self-center py-1 text-[0.6875rem]/snug text-muted-foreground"
    >
      <HugeiconsIcon
        icon={InformationCircleIcon}
        strokeWidth={2}
        aria-hidden
        className="mt-px size-3.5 shrink-0"
      />
      <p className="flex min-w-0 flex-col gap-0.5">
        <span>{costNotice}</span>
        {contextNote && (
          <span className="font-medium text-foreground">{contextNote}</span>
        )}
      </p>
    </div>
  )
}

/** "Fix N fields before generating", announced once and shown in red. */
export function InvalidSummary() {
  const { t } = useLocale()
  const invalidCount = useInvalidCount()
  const summary = invalidCount > 0 ? t.form.errors.summary(invalidCount) : ""

  return (
    <>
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
    </>
  )
}
