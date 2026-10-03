import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { strings } from "@/lib/strings"

const copy = strings.createPost.form
const HEADING_ID = "form-heading"
const GENERATE_HINT_ID = "generate-hint"

/**
 * Static outline of the create-post form. Inputs, uploads and validation are
 * intentionally absent until T1b; only the section structure is shown.
 */
export function FormOutline() {
  return (
    <section aria-labelledby={HEADING_ID} className="min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id={HEADING_ID}>{copy.heading}</h2>
          </CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </CardHeader>

        <CardContent>
          <ol className="flex flex-col">
            {copy.steps.map((step, index) => (
              <li key={step.number} className="flex flex-col">
                {index > 0 && <Separator className="my-4" />}
                <div className="flex gap-3">
                  <span
                    aria-hidden
                    className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums"
                  >
                    {step.number}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1 pt-0.5">
                    <h3 className="text-sm font-medium">
                      <span className="sr-only">{step.number} </span>
                      {step.title}
                    </h3>
                    <p className="text-xs/relaxed text-muted-foreground">
                      {step.note}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-2 border-t">
          <Button size="lg" disabled aria-describedby={GENERATE_HINT_ID}>
            {copy.generate}
          </Button>
          <p
            id={GENERATE_HINT_ID}
            className="text-center text-xs text-muted-foreground"
          >
            {copy.generateHint}
          </p>
        </CardFooter>
      </Card>
    </section>
  )
}
