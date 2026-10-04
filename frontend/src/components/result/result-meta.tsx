import { useLocale } from "@/components/locale-provider"
import type { Generation } from "@/lib/generation/types"

/**
 * One compact row with thin dividers: model | size | quality | format |
 * duration. Labels are visually hidden (values are self-explanatory) but
 * read by screen readers. Unknown values are omitted, never invented; no
 * cost is shown.
 */
export function ResultMeta({ generation }: { generation: Generation }) {
  const { t } = useLocale()
  const copy = t.result.meta
  const { settings, durationMs } = generation
  const items = [
    { label: copy.model, value: settings.model },
    // The API reports "1024x1280" and "png"; shown as 1024×1280 · PNG.
    { label: copy.size, value: settings.size.replace("x", "×") },
    { label: copy.quality, value: settings.quality },
    { label: copy.format, value: settings.format.toUpperCase() },
    {
      label: copy.duration,
      value:
        durationMs === null
          ? null
          : t.result.active.seconds(Math.round(durationMs / 1000)),
    },
  ].filter((item): item is { label: string; value: string } => !!item.value)

  return (
    <dl
      aria-label={copy.label}
      className="flex flex-wrap items-center gap-y-1 text-xs text-muted-foreground tabular-nums"
    >
      {items.map((item, index) => (
        <div key={item.label} className="flex items-center">
          {/* A plain divider span: <dl> only allows dt/dd groups as children,
              so the Separator component (a role=separator div) cannot be used
              here. */}
          {index > 0 && (
            <span aria-hidden className="mx-2.5 h-3 w-px bg-border" />
          )}
          <dt className="sr-only">{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
