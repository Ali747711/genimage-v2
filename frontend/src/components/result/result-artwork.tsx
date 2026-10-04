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
  /** `canvas` fills the 4:5 frame; `compact` is a small card thumbnail. */
  variant?: "canvas" | "compact"
}

/**
 * The generated poster, uncropped (`object-contain` at its intrinsic ratio).
 * Fixture output carries a badge on the image so a sample can never pass for
 * a generated result; the canvas adds the caption under the frame.
 */
export function ResultArtwork({
  generation,
  output,
  variant = "canvas",
}: ResultArtworkProps) {
  const { t } = useLocale()
  const copy = t.result
  const isFixture = generation.source === "fixture"

  return (
    <figure
      className={cn(
        "relative",
        variant === "canvas" ? "h-full w-full" : "w-full"
      )}
    >
      <img
        src={output.url}
        width={output.width}
        height={output.height}
        alt={isFixture ? copy.fixtureAlt : copy.completed.alt}
        decoding="async"
        className={cn(
          "block object-contain",
          variant === "canvas"
            ? "h-full w-full"
            : "h-auto w-full rounded-md ring-1 ring-foreground/10"
        )}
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
      {isFixture && variant === "compact" && (
        <figcaption className="sr-only">
          {copy.fixtureCaptionLead} {copy.fixtureCaption}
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
