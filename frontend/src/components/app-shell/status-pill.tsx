import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import type { GenerationController } from "@/hooks/use-generation"
import type { Messages } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Tone = "loading" | "ready" | "fixture" | "warning" | "down"

export interface StatusCopy {
  title: string
  detail: string
  /** The server mode in words, once `/api/config` has been read. */
  modeName: string | null
  tone: Tone
}

/** Title and detail for the current server state, most urgent first. */
function statusLines(
  generation: GenerationController,
  copy: Messages["status"]
): [string, string] {
  const { connection } = generation
  if (connection === "loading") return [copy.connecting, copy.connectingDetail]
  if (connection === "unreachable") {
    return [copy.unreachable, copy.unreachableDetail]
  }
  if (connection === "lost") return [copy.lost, copy.lostDetail]
  if (generation.readiness === "not_configured") {
    return [copy.notConfigured, copy.notConfiguredDetail]
  }
  return generation.mode === "fixture"
    ? [copy.previewMode, copy.previewDetail]
    : [copy.ready, copy.readyDetail]
}

function statusTone(generation: GenerationController): Tone {
  const { connection } = generation
  if (connection === "loading") return "loading"
  if (connection === "unreachable" || connection === "lost") return "down"
  if (generation.readiness === "not_configured") return "warning"
  return generation.mode === "fixture" ? "fixture" : "ready"
}

/** Readiness and mode from `/api/config`, shared by the pill and the sheet. */
export function useStatusCopy(): StatusCopy {
  const { t } = useLocale()
  const { generation } = useCreatePost()
  const [title, detail] = statusLines(generation, t.status)
  return {
    title,
    detail,
    modeName: generation.mode ? t.status.modes[generation.mode] : null,
    tone: statusTone(generation),
  }
}

const DOT_TONE: Record<Tone, string> = {
  loading: "animate-pulse bg-muted-foreground/50",
  ready: "bg-success",
  // Fixture mode is never shown as "ready": it is a labeled local test.
  fixture: "bg-warning",
  warning: "bg-warning",
  down: "bg-destructive",
}

/** Compact "OpenAI ready · OpenAI API" pill; the detail is read by AT. */
export function StatusPill() {
  const { t } = useLocale()
  const { title, detail, modeName, tone } = useStatusCopy()

  return (
    <p
      title={detail}
      className="flex h-7 min-w-0 items-center gap-1.5 rounded-full border bg-background px-2.5 text-xs"
    >
      <span
        aria-hidden
        className={cn("size-1.5 shrink-0 rounded-full", DOT_TONE[tone])}
      />
      <span className="truncate font-medium">{title}</span>
      {modeName && (
        <>
          <span aria-hidden className="text-muted-foreground max-sm:hidden">
            ·
          </span>
          <span className="truncate text-muted-foreground max-sm:hidden">
            {modeName}
          </span>
        </>
      )}
      <span className="sr-only">
        {detail}. {modeName && t.status.mode(modeName)}
      </span>
    </p>
  )
}
