import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import {
  DEFAULT_LOCALE,
  HTML_LANG,
  MESSAGES,
  type Locale,
  type Messages,
} from "@/lib/i18n"
import { formatBytes } from "@/lib/image-file"

interface LocaleContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: Messages
  /** File sizes in the UI language's units and decimal separator. */
  formatBytes: (bytes: number) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

/**
 * UI language for the whole app. Kept in memory only (default Uzbek); the
 * poster language is a separate form field and never follows this value.
 */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)

  // Screen readers pick pronunciation from <html lang>.
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[locale]
  }, [locale])

  const value = useMemo(() => {
    const t = MESSAGES[locale]
    return {
      locale,
      setLocale,
      t,
      formatBytes: (bytes: number) =>
        formatBytes(bytes, t.units, HTML_LANG[locale]),
    }
  }, [locale])

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  )
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext)
  if (!context) throw new Error("useLocale must be used inside LocaleProvider")
  return context
}
