import { Album02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { strings } from "@/lib/strings"

const copy = strings.inspiration

export function InspirationPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col p-4 md:p-6 lg:p-8">
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={Album02Icon} strokeWidth={2} aria-hidden />
          </EmptyMedia>
          <EmptyTitle>
            <h2>{copy.emptyTitle}</h2>
          </EmptyTitle>
          <EmptyDescription>{copy.emptyDescription}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
