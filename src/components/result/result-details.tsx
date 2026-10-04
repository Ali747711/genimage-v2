import { useCreatePost } from "@/components/create-post/create-post-provider"
import { PreviousResult } from "@/components/result/result-notices"
import { ResultNotes } from "@/components/result/result-notes"
import { ResultPrompt } from "@/components/result/result-prompt"

/**
 * Advanced details under the composer: the request's advisory "Model notes",
 * the collapsed read-only prompt with Copy, and — while a new request runs —
 * the last good poster as a compact card so it stays downloadable.
 */
export function ResultDetails() {
  const { generation } = useCreatePost()
  const { view } = generation
  if (view.kind === "empty") return null

  const settled = view.kind === "active" ? null : view.generation
  const runningPrevious = view.kind === "active" ? view.previous : null

  return (
    <div className="flex flex-col gap-3 empty:hidden">
      {settled && <ResultNotes generation={settled} />}
      {settled?.prompt && <ResultPrompt prompt={settled.prompt} />}
      {runningPrevious && <PreviousResult generation={runningPrevious} />}
    </div>
  )
}
