import type { ReactNode } from "react"

import { useLocale } from "@/components/locale-provider"
import { Separator } from "@/components/ui/separator"

interface FormStepProps {
  number: number
  title: string
  note: string
  separated?: boolean
  children?: ReactNode
}

/** One numbered section of the create-post form. */
export function FormStep({
  number,
  title,
  note,
  separated = false,
  children,
}: FormStepProps) {
  const { t } = useLocale()

  return (
    <li className="flex flex-col">
      {separated && <Separator className="my-4" />}
      <div className="flex gap-3">
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums"
        >
          {number}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3 pt-0.5">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium">
              <span className="sr-only">{t.form.stepLabel(number)} </span>
              {title}
            </h3>
            <p className="text-xs/relaxed text-muted-foreground">{note}</p>
          </div>
          {children}
        </div>
      </div>
    </li>
  )
}
