import {
  Download04Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import type { Generation, GenerationOutput } from "@/lib/generation/types"
import { cn } from "@/lib/utils"

interface ResultArtworkProps {
  generation: Generation
  output: GenerationOutput
  /** Smaller frame for an earlier result shown under a failure or a run. */
  compact?: boolean
}

/**
 * The generated poster, uncropped (`object-contain` at its intrinsic ratio).
 * Fixture output carries a badge on the image and a caption, so a sample can
 * never pass for a generated result.
 */
export function ResultArtwork({
  generation,
  output,
  compact = false,
}: ResultArtworkProps) {
  const { t } = useLocale()
  const copy = t.result
  const isFixture = generation.source === "fixture"

  return (
    <figure
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border bg-muted/40",
        compact ? "p-3" : "p-3 md:p-5"
      )}
    >
      {/*
        Full size: below lg capped at 28rem; at lg+ the width is capped so the
        whole 4:5 frame fits under the top bar, actions and metadata.
      */}
      <div
        className={cn(
          "relative w-full",
          compact
            ? "max-w-56"
            : "max-w-md lg:max-w-[min(100%,max(16rem,calc((100svh_-_19rem)_*_0.8)))]"
        )}
      >
        <img
          src={output.url}
          width={output.width}
          height={output.height}
          alt={isFixture ? copy.fixtureAlt : copy.completed.alt}
          decoding="async"
          className="block h-auto w-full rounded-md object-contain ring-1 ring-foreground/10"
        />
        {isFixture && (
          <Badge className="absolute top-2 right-2">
            <HugeiconsIcon
              icon={InformationCircleIcon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
            {copy.fixtureBadge}
          </Badge>
        )}
      </div>
      {isFixture && (
        <figcaption className="max-w-md text-center text-xs/relaxed text-muted-foreground">
          <span className="font-medium text-foreground">
            {copy.fixtureCaptionLead}
          </span>{" "}
          {copy.fixtureCaption}
        </figcaption>
      )}
    </figure>
  )
}

interface DownloadLinkProps {
  output: GenerationOutput
  className?: string
}

/**
 * Downloads the saved file directly (no provider call). A plain anchor, so
 * the browser handles the save without any fetch from the app.
 */
export function DownloadLink({ output, className }: DownloadLinkProps) {
  const { t } = useLocale()
  return (
    <a
      href={output.downloadUrl}
      download={output.fileName}
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        "max-md:h-11",
        className
      )}
    >
      <HugeiconsIcon
        icon={Download04Icon}
        strokeWidth={2}
        data-icon="inline-start"
        aria-hidden
      />
      {t.result.completed.download}
    </a>
  )
}
