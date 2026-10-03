import type { ReactNode } from "react"

import { ImageDropzone } from "@/components/create-post/image-dropzone"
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
import { useImageSlot, type GallerySelection } from "@/hooks/use-image-slot"
import { strings } from "@/lib/strings"

const copy = strings.createPost.form
const HEADING_ID = "form-heading"
const GENERATE_HINT_ID = "generate-hint"

interface FormStepProps {
  step: { number: number; title: string; note: string }
  separated?: boolean
  children?: ReactNode
}

function FormStep({ step, separated = false, children }: FormStepProps) {
  return (
    <li className="flex flex-col">
      {separated && <Separator className="my-4" />}
      <div className="flex gap-3">
        <span
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums"
        >
          {step.number}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3 pt-0.5">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium">
              <span className="sr-only">{step.number} </span>
              {step.title}
            </h3>
            <p className="text-xs/relaxed text-muted-foreground">{step.note}</p>
          </div>
          {children}
        </div>
      </div>
    </li>
  )
}

/**
 * The create-post form. Product and Inspiration accept local images;
 * Instructions & details is still an outline and Generate stays disabled
 * until the remaining fields and the API exist.
 */
export function FormOutline() {
  const product = useImageSlot()
  // Gallery picks (later task) replace an upload through the same slot, so
  // exactly one inspiration is ever active.
  const inspiration = useImageSlot<GallerySelection>()
  const productBytes = product.upload?.file.size ?? 0
  const inspirationBytes = inspiration.upload?.file.size ?? 0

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
            <FormStep step={copy.product}>
              <ImageDropzone
                id="product-image"
                chooseLabel={copy.product.choose}
                previewAlt={copy.product.previewAlt}
                slot={product}
                reservedBytes={inspirationBytes}
              />
            </FormStep>
            <FormStep step={copy.inspiration} separated>
              <ImageDropzone
                id="inspiration-image"
                chooseLabel={copy.inspiration.choose}
                previewAlt={copy.inspiration.previewAlt}
                slot={inspiration}
                reservedBytes={productBytes}
              />
            </FormStep>
            <FormStep step={copy.details} separated />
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
