import { BriefFields } from "@/components/create-post/brief-fields"
import { useCreatePost } from "@/components/create-post/create-post-provider"
import { FormStep } from "@/components/create-post/form-step"
import { GenerateControls } from "@/components/create-post/generate-controls"
import { ImageDropzone } from "@/components/create-post/image-dropzone"
import { InspirationStep } from "@/components/create-post/inspiration-step"
import { useLocale } from "@/components/locale-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const HEADING_ID = "form-heading"

/**
 * The create-post form. Deliberately not a <form>: pressing Enter in a field
 * must never start a paid generation; only the Generate button does.
 */
export function PostForm() {
  const { t } = useLocale()
  const copy = t.form
  const { product, inspiration, submitAttempted } = useCreatePost()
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
            <FormStep
              number={1}
              title={copy.product.title}
              note={copy.product.note}
            >
              <ImageDropzone
                id="product-image"
                chooseLabel={copy.product.choose}
                previewAlt={copy.product.previewAlt}
                slot={product}
                reservedBytes={inspirationBytes}
                requiredError={
                  submitAttempted && !product.upload
                    ? copy.product.required
                    : null
                }
              />
            </FormStep>
            <FormStep
              number={2}
              title={copy.inspiration.title}
              note={copy.inspiration.note}
              separated
            >
              <InspirationStep />
            </FormStep>
            <FormStep
              number={3}
              title={copy.details.title}
              note={copy.details.note}
              separated
            >
              <BriefFields />
            </FormStep>
          </ol>
        </CardContent>

        <CardFooter className="border-t">
          <GenerateControls />
        </CardFooter>
      </Card>
    </section>
  )
}
