import { InformationCircleIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { ResultMeta } from "@/components/result/result-meta"
import { ResultToolbar } from "@/components/result/result-toolbar"
import { Badge } from "@/components/ui/badge"

/**
 * Page header in the OpenRouter style: title and context on the left, the
 * result toolbar on the right, and the generation metadata row underneath
 * once a poster is completed.
 */
export function ResultHeader() {
  const { t } = useLocale()
  const { generation } = useCreatePost()
  const { view } = generation
  const completed = view.kind === "completed" ? view.generation : null
  const isFixture = generation.mode === "fixture"

  return (
    <header className="flex flex-col gap-3 px-4 pt-2 md:px-6 lg:px-8 lg:pt-5 lg:[grid-area:header]">
      {/* At lg the toolbar never drops under the title: the title block
          shrinks and its context line wraps instead (keeps the header short
          so the canvas and composer fit above the fold). */}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 lg:flex-nowrap">
        <div className="flex min-w-0 flex-col gap-1 lg:flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-xl font-semibold tracking-tight">
              {t.pages.create.title}
            </h1>
            {isFixture && (
              <Badge variant="outline">
                <HugeiconsIcon
                  icon={InformationCircleIcon}
                  strokeWidth={2}
                  data-icon="inline-start"
                  aria-hidden
                />
                {t.result.fixtureBadge}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {t.pages.create.context}
            {isFixture && (
              <>
                <span aria-hidden> · </span>
                {t.result.fixtureFlow}
              </>
            )}
          </p>
        </div>
        <ResultToolbar />
      </div>
      {completed && <ResultMeta generation={completed} />}
    </header>
  )
}
