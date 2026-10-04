import { Composer } from "@/components/create-post/composer"
import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { ResultCanvas } from "@/components/result/result-canvas"
import { ResultDetails } from "@/components/result/result-details"
import { isActiveStage } from "@/lib/generation/types"
import type { ResultView } from "@/lib/generation/view"
import type { Messages } from "@/lib/i18n"

/**
 * Polite announcement for progress and success. Failures and interruptions
 * announce themselves through role="alert" callouts instead.
 */
function announcement(view: ResultView, copy: Messages["result"]): string {
  if (view.kind === "completed") return copy.completed.announce
  if (view.kind === "active" && isActiveStage(view.generation.status)) {
    return `${copy.stages[view.generation.status]}…`
  }
  return ""
}

/**
 * The creative core (Meta style): notices, the 4:5 canvas, the pill composer
 * that sends, then the advanced details. Everything is centred on one axis.
 */
export function ResultStage() {
  const { t } = useLocale()
  const { generation } = useCreatePost()

  return (
    <div className="flex min-w-0 flex-col items-center gap-4 px-4 pt-4 pb-10 md:px-6 lg:px-8 lg:[grid-area:main]">
      <ResultCanvas />
      <div className="w-full max-w-3xl">
        <Composer />
      </div>
      <div className="w-full max-w-3xl">
        <ResultDetails />
      </div>
      <p role="status" className="sr-only">
        {announcement(generation.view, t.result)}
      </p>
    </div>
  )
}
