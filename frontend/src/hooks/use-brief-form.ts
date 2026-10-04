import { useCallback, useState } from "react"

import {
  BRIEF_TEXT_FIELDS,
  detectLanguageMismatch,
  EMPTY_BRIEF,
  validateBrief,
  validateBriefField,
  type BriefFieldError,
  type BriefTextField,
  type LanguageMismatch,
  type PosterLanguage,
  type PostBrief,
} from "@/lib/post-brief"

type FieldErrors = Readonly<Record<BriefTextField, BriefFieldError | null>>

const NO_ERRORS: FieldErrors = {
  productName: null,
  offerDetails: null,
  exactText: null,
  creativeInstructions: null,
}

export interface BriefForm {
  values: PostBrief
  errors: FieldErrors
  mismatch: LanguageMismatch | null
  setText: (field: BriefTextField, value: string) => void
  blurText: (field: BriefTextField) => void
  setPosterLanguage: (language: PosterLanguage) => void
  /** Validates every field, shows all errors and returns the invalid ones. */
  validateAll: () => BriefTextField[]
}

/**
 * Brief values plus validation timing: a field is checked on blur once it
 * has been edited, and on Generate. While typing, only a field that already
 * shows an error is re-checked, so the error clears as soon as it is fixed.
 * `initial` restores text after a reload; it is read on the first render only.
 */
export function useBriefForm(initial: PostBrief = EMPTY_BRIEF): BriefForm {
  const [values, setValues] = useState<PostBrief>(initial)
  const [errors, setErrors] = useState<FieldErrors>(NO_ERRORS)
  const [edited, setEdited] = useState<ReadonlySet<BriefTextField>>(
    () => new Set()
  )
  // The mismatch warning waits until the seller leaves the exact-text field
  // (or submits), instead of flashing on the first keystroke.
  const [copyReviewed, setCopyReviewed] = useState(false)

  const setText = useCallback((field: BriefTextField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setEdited((current) =>
      current.has(field) ? current : new Set([...current, field])
    )
    setErrors((current) =>
      current[field]
        ? { ...current, [field]: validateBriefField(field, value) }
        : current
    )
  }, [])

  const blurText = useCallback(
    (field: BriefTextField) => {
      if (field === "exactText") setCopyReviewed(true)
      if (!edited.has(field) && !errors[field]) return
      setErrors((current) => ({
        ...current,
        [field]: validateBriefField(field, values[field]),
      }))
    },
    [edited, errors, values]
  )

  const setPosterLanguage = useCallback((posterLanguage: PosterLanguage) => {
    setValues((current) => ({ ...current, posterLanguage }))
  }, [])

  const validateAll = useCallback(() => {
    const found = validateBrief(values)
    setErrors({ ...NO_ERRORS, ...found })
    setCopyReviewed(true)
    return BRIEF_TEXT_FIELDS.filter((field) => found[field])
  }, [values])

  const mismatch = copyReviewed
    ? detectLanguageMismatch(values.posterLanguage, values.exactText)
    : null

  return {
    values,
    errors,
    mismatch,
    setText,
    blurText,
    setPosterLanguage,
    validateAll,
  }
}
