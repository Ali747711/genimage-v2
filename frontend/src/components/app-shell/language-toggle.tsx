import { Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  HTML_LANG,
  isLocale,
  LOCALE_AUTONYMS,
  LOCALES,
  type Locale,
} from "@/lib/i18n"
import { cn } from "@/lib/utils"

const SHORT_CODES: Readonly<Record<Locale, string>> = { uz: "UZ", ru: "RU" }

interface LanguageToggleProps {
  /** Two-letter codes for the app bar; full names in the mobile sheet. */
  compact?: boolean
  /** Id of a visible label; otherwise the group is labelled by itself. */
  labelledBy?: string
  className?: string
}

/** UI language only; the poster language is chosen in the form. */
export function LanguageToggle({
  compact = false,
  labelledBy,
  className,
}: LanguageToggleProps) {
  const { t, locale, setLocale } = useLocale()

  return (
    <ToggleGroup
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : t.status.language}
      variant="outline"
      size="sm"
      spacing={0}
      value={[locale]}
      // Pressing the active language reports an empty array; keep it.
      onValueChange={(next) => {
        const chosen = next.find(isLocale)
        if (chosen) setLocale(chosen)
      }}
      className={cn(compact ? "shrink-0" : "w-full", className)}
    >
      {LOCALES.map((item) => (
        <ToggleGroupItem
          key={item}
          value={item}
          lang={HTML_LANG[item]}
          title={compact ? LOCALE_AUTONYMS[item] : undefined}
          className={cn(
            "font-medium",
            compact ? "h-7 min-w-9 px-2" : "h-9 flex-1 max-md:h-11"
          )}
        >
          {!compact && item === locale && (
            <HugeiconsIcon
              icon={Tick02Icon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
          )}
          {compact ? SHORT_CODES[item] : LOCALE_AUTONYMS[item]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
