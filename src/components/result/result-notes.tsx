import { Idea01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useLocale } from "@/components/locale-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { Generation } from "@/lib/generation/types"

/**
 * The prompt step's concept summary and warnings, shown beside the result as
 * advisory notes (PRD §6). They never change the seller's inputs.
 */
export function ResultNotes({ generation }: { generation: Generation }) {
  const { t } = useLocale()
  const copy = t.result.notes
  const { conceptSummary, warnings } = generation
  if (!conceptSummary && warnings.length === 0) return null

  return (
    <Alert role="note">
      <HugeiconsIcon icon={Idea01Icon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription className="flex flex-col gap-2">
        {conceptSummary && (
          <div>
            <span className="font-medium text-foreground">
              {copy.concept}:
            </span>{" "}
            {conceptSummary}
          </div>
        )}
        {warnings.length > 0 && (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-foreground">
              {copy.warnings}:
            </span>
            <ul className="list-disc pl-4">
              {warnings.map((warning, index) => (
                <li key={`${index}-${warning}`}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="text-[0.6875rem]">{copy.advisory}</div>
      </AlertDescription>
    </Alert>
  )
}
