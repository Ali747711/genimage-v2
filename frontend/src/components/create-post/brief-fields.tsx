import { Alert02Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { BriefTextFieldControl } from "@/components/create-post/brief-text-field"
import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  FieldDescription,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  POSTER_LANGUAGES,
  type LanguageMismatch,
  type PosterLanguage,
} from "@/lib/post-brief"

const LEGEND_ID = "poster-language-legend"
const HELP_ID = "poster-language-help"

function isPosterLanguage(value: string): value is PosterLanguage {
  return POSTER_LANGUAGES.some((language) => language === value)
}

function PosterLanguageField() {
  const { t } = useLocale()
  const { brief } = useCreatePost()
  const copy = t.form.fields.posterLanguage

  return (
    <FieldSet className="gap-2">
      <FieldLegend id={LEGEND_ID} variant="label" className="mb-0">
        {copy.label}
      </FieldLegend>
      <FieldDescription id={HELP_ID}>{copy.help}</FieldDescription>
      <ToggleGroup
        aria-labelledby={LEGEND_ID}
        aria-describedby={HELP_ID}
        variant="outline"
        spacing={0}
        value={[brief.values.posterLanguage]}
        // Single choice that can't be emptied: pressing the active option
        // reports an empty array, which is ignored.
        onValueChange={(next) => {
          const language = next.find(isPosterLanguage)
          if (language) brief.setPosterLanguage(language)
        }}
        className="w-full"
      >
        {POSTER_LANGUAGES.map((language) => (
          <ToggleGroupItem
            key={language}
            value={language}
            className="flex-1 max-md:h-11"
          >
            {/* A tick, not only the fill, marks the chosen language. */}
            {language === brief.values.posterLanguage && (
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2}
                data-icon="inline-start"
                aria-hidden
              />
            )}
            {copy.options[language]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FieldSet>
  )
}

/**
 * Non-blocking advice. The visible callout is hidden from assistive tech and
 * mirrored by an always-mounted polite live region (sr-only, so it adds no
 * gap), which announces reliably when the warning appears.
 */
function MismatchWarning({ mismatch }: { mismatch: LanguageMismatch | null }) {
  const { t } = useLocale()
  const copy = t.form.mismatch
  const message =
    mismatch === "cyrillic_in_uzbek"
      ? copy.cyrillicInUzbek
      : mismatch === "latin_in_russian"
        ? copy.latinInRussian
        : null

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {message && `${copy.title}. ${message}`}
      </p>
      {message && (
        <Alert role="note" aria-hidden>
          <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
          <AlertTitle>{copy.title}</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
    </>
  )
}

/**
 * Section 3 "Details": name, offer facts, exact copy and poster language.
 * The creative instructions live in the composer under the result canvas.
 */
export function BriefFields() {
  const { brief } = useCreatePost()

  return (
    <FieldGroup className="gap-5">
      <BriefTextFieldControl field="productName" />
      <BriefTextFieldControl field="offerDetails" multiline />
      <BriefTextFieldControl field="exactText" multiline />
      <PosterLanguageField />
      <MismatchWarning mismatch={brief.mismatch} />
    </FieldGroup>
  )
}
