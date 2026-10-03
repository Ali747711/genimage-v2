import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Badge } from "@/components/ui/badge"
import { strings } from "@/lib/strings"

const copy = strings.createPost.preview
const HEADING_ID = "preview-heading"

// Intrinsic size of public/fixtures/fixture-poster.jpg (≈4:5). Passing it lets
// the browser reserve the exact ratio before the image loads.
const FIXTURE = {
  src: "/fixtures/fixture-poster.jpg",
  width: 1122,
  height: 1402,
} as const

/**
 * Layout-only fixture so the preview region has realistic content before the
 * generation pipeline exists. Labelled on the image and in the caption so it
 * can never be mistaken for a generated result.
 */
export function FixturePreview() {
  return (
    <section
      aria-labelledby={HEADING_ID}
      className="flex min-w-0 flex-col gap-3"
    >
      <h2 id={HEADING_ID} className="font-heading text-sm font-medium">
        {copy.heading}
      </h2>

      <figure className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-muted/50 p-4 md:p-6">
        {/*
          Below lg the poster is capped at 28rem wide. At lg+ its width is
          capped so the full 4:5 height fits under the top bar and section
          chrome (~15rem), never below 16rem wide.
        */}
        <div className="relative w-full max-w-md lg:max-w-[min(100%,max(16rem,calc((100svh_-_15rem)_*_0.8)))]">
          <img
            src={FIXTURE.src}
            width={FIXTURE.width}
            height={FIXTURE.height}
            alt={copy.alt}
            decoding="async"
            className="block h-auto w-full rounded-md object-contain ring-1 ring-foreground/10"
          />
          <Badge className="absolute top-3 right-3">
            <HugeiconsIcon
              icon={InformationCircleIcon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
            {copy.badge}
          </Badge>
        </div>

        <figcaption className="text-center text-xs/relaxed text-muted-foreground">
          <span className="font-medium text-foreground">
            {copy.captionLead}
          </span>{" "}
          {copy.caption}
        </figcaption>
      </figure>
    </section>
  )
}
