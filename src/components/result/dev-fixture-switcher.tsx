import { TestTube01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { Button } from "@/components/ui/button"
import {
  buildFixtureScenario,
  type FixtureScenarioId,
} from "@/lib/generation/fixture-client"

// Developer tooling only (rendered behind import.meta.env.DEV), so the labels
// stay in English and are not part of the reviewed UI locales.
const SCENARIOS: readonly { id: FixtureScenarioId; label: string }[] = [
  { id: "empty", label: "Empty" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "failed", label: "Failed: timeout" },
  { id: "failed_after_success", label: "Failed + previous" },
  { id: "failed_refused", label: "Failed: refused" },
  { id: "failed_billing", label: "Failed: billing" },
  { id: "interrupted", label: "Interrupted" },
  { id: "busy", label: "Busy" },
  { id: "not_configured", label: "Not configured" },
]

const LABEL_ID = "dev-fixture-label"

/** Jumps the result region to any fixture state for layout review. */
export function DevFixtureSwitcher() {
  const { generation } = useCreatePost()

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
      <p
        id={LABEL_ID}
        className="flex items-center gap-1.5 text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase"
      >
        <HugeiconsIcon
          icon={TestTube01Icon}
          strokeWidth={2}
          aria-hidden
          className="size-3"
        />
        Dev only · fixture states
      </p>
      <div
        role="group"
        aria-labelledby={LABEL_ID}
        className="flex flex-wrap gap-1"
      >
        {SCENARIOS.map((scenario) => (
          <Button
            key={scenario.id}
            variant="outline"
            size="sm"
            onClick={() =>
              generation.applyScenario(buildFixtureScenario(scenario.id))
            }
          >
            {scenario.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
