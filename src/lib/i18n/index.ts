import { ru } from "./ru"
import { uz, type Messages } from "./uz"

export type { Messages }

export type Locale = "uz" | "ru"

export const DEFAULT_LOCALE: Locale = "uz"

export const LOCALES: readonly Locale[] = ["uz", "ru"]

export const MESSAGES: Readonly<Record<Locale, Messages>> = { uz, ru }

/** BCP 47 tags for `<html lang>`; Uzbek is written in Latin script here. */
export const HTML_LANG: Readonly<Record<Locale, string>> = {
  uz: "uz-Latn",
  ru: "ru",
}

/** Each language named in itself, so a reader can always find their own. */
export const LOCALE_AUTONYMS: Readonly<Record<Locale, string>> = {
  uz: "O‘zbekcha",
  ru: "Русский",
}

export function isLocale(value: string): value is Locale {
  return LOCALES.some((locale) => locale === value)
}
