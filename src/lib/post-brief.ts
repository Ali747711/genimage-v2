/**
 * The seller's written brief (PRD §5.1) and its client-side rules. Errors are
 * codes, not text, so they re-render correctly when the UI language changes.
 * The server re-validates; these checks only give early feedback.
 */

export type PosterLanguage = "uz" | "ru"

export const POSTER_LANGUAGES: readonly PosterLanguage[] = ["uz", "ru"]

/** Plain strings only, so the brief can be serialized for session recovery. */
export interface PostBrief {
  productName: string
  offerDetails: string
  exactText: string
  creativeInstructions: string
  posterLanguage: PosterLanguage
}

export type BriefTextField = Exclude<keyof PostBrief, "posterLanguage">

interface TextFieldRule {
  maxLength: number
  required: boolean
}

export const BRIEF_RULES: Readonly<Record<BriefTextField, TextFieldRule>> = {
  productName: { maxLength: 120, required: true },
  offerDetails: { maxLength: 1500, required: false },
  exactText: { maxLength: 400, required: false },
  creativeInstructions: { maxLength: 1500, required: true },
}

/** DOM order of the text fields, used to focus the first invalid one. */
export const BRIEF_TEXT_FIELDS: readonly BriefTextField[] = [
  "productName",
  "offerDetails",
  "exactText",
  "creativeInstructions",
]

export const EMPTY_BRIEF: PostBrief = {
  productName: "",
  offerDetails: "",
  exactText: "",
  creativeInstructions: "",
  posterLanguage: "uz",
}

export type BriefFieldError =
  { code: "required" } | { code: "too_long"; max: number; over: number }

export type BriefErrors = Partial<Record<BriefTextField, BriefFieldError>>

/**
 * Counts Unicode code points, not UTF-16 units, so Cyrillic, Latin and most
 * emoji count as one each. The server must count the same way (`[...s]`).
 */
export function countCharacters(value: string): number {
  return [...value].length
}

export function validateBriefField(
  field: BriefTextField,
  value: string
): BriefFieldError | null {
  const rule = BRIEF_RULES[field]
  // Whitespace-only text would reach the model as an empty instruction.
  if (rule.required && value.trim() === "") return { code: "required" }
  const length = countCharacters(value)
  if (length > rule.maxLength) {
    return {
      code: "too_long",
      max: rule.maxLength,
      over: length - rule.maxLength,
    }
  }
  return null
}

export function validateBrief(brief: PostBrief): BriefErrors {
  return BRIEF_TEXT_FIELDS.reduce<BriefErrors>((errors, field) => {
    const error = validateBriefField(field, brief[field])
    return error ? { ...errors, [field]: error } : errors
  }, {})
}

export type LanguageMismatch = "cyrillic_in_uzbek" | "latin_in_russian"

const CYRILLIC = /\p{Script=Cyrillic}/u
const LATIN = /\p{Script=Latin}/u

/**
 * Advisory only: flags exact copy that looks like the other poster language.
 * Russian copy may legitimately contain Latin brand names, so it is flagged
 * only when it has no Cyrillic at all. The text itself is never changed.
 */
export function detectLanguageMismatch(
  language: PosterLanguage,
  exactText: string
): LanguageMismatch | null {
  if (language === "uz" && CYRILLIC.test(exactText)) return "cyrillic_in_uzbek"
  if (language === "ru" && LATIN.test(exactText) && !CYRILLIC.test(exactText)) {
    return "latin_in_russian"
  }
  return null
}
