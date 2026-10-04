import type { ChangeEvent } from "react"

import {
  FOCUS_IDS,
  useCreatePost,
} from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Messages } from "@/lib/i18n"
import {
  BRIEF_RULES,
  countCharacters,
  type BriefFieldError,
  type BriefTextField,
} from "@/lib/post-brief"
import { cn } from "@/lib/utils"

function errorMessage(
  field: BriefTextField,
  error: BriefFieldError,
  copy: Messages["form"]["errors"]
): string {
  if (error.code === "too_long") return copy.tooLong(error.max, error.over)
  return field === "productName"
    ? copy.productNameRequired
    : copy.creativeInstructionsRequired
}

/**
 * Everything a brief text control needs: ids, described-by wiring, the live
 * length and the localized error. Shared by the panel fields and the
 * composer textarea so both validate and announce the same way.
 */
export function useBriefTextField(field: BriefTextField) {
  const { t } = useLocale()
  const { brief } = useCreatePost()
  const copy = t.form.fields[field]
  const rule = BRIEF_RULES[field]
  const value = brief.values[field]
  const error = brief.errors[field]
  const length = countCharacters(value)
  const id = FOCUS_IDS.field(field)
  const ids = { help: `${id}-help`, count: `${id}-count`, error: `${id}-error` }
  const describedBy = [ids.help, ids.count, error && ids.error]
    .filter(Boolean)
    .join(" ")

  const controlProps = {
    id,
    name: field,
    value,
    required: rule.required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    onBlur: () => brief.blurText(field),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      brief.setText(field, event.target.value),
  }

  return {
    copy,
    rule,
    value,
    error,
    length,
    id,
    ids,
    controlProps,
    message: error ? errorMessage(field, error, t.form.errors) : null,
  }
}

interface CharCounterProps {
  id: string
  length: number
  max: number
}

/** "12/120" for sighted users; the sentence form for screen readers. */
export function CharCounter({ id, length, max }: CharCounterProps) {
  const { t } = useLocale()
  return (
    <span
      id={id}
      className={cn(
        "ml-auto shrink-0 text-[0.625rem] text-muted-foreground tabular-nums",
        length > max && "font-medium text-destructive"
      )}
    >
      <span aria-hidden>
        {length}/{max}
      </span>
      <span className="sr-only">{t.form.counter(length, max)}</span>
    </span>
  )
}

interface BriefTextFieldProps {
  field: BriefTextField
  multiline?: boolean
}

/**
 * Labeled text field with help, a live character counter and an error that
 * is announced when it appears. No `maxLength`: pasted text is never cut off
 * silently; the counter and error explain how much to shorten instead.
 */
export function BriefTextFieldControl({
  field,
  multiline = false,
}: BriefTextFieldProps) {
  const { t } = useLocale()
  const { copy, rule, error, length, id, ids, controlProps, message } =
    useBriefTextField(field)

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>
        {copy.label}
        {!rule.required && (
          <span className="font-normal text-muted-foreground">
            ({t.form.optional})
          </span>
        )}
      </FieldLabel>
      <FieldDescription id={ids.help}>{copy.help}</FieldDescription>
      {multiline ? (
        <Textarea
          {...controlProps}
          rows={3}
          // 16px on touch layouts stops iOS from zooming into the field;
          // typed text stays neutral when the Field turns its labels red.
          className="max-h-64 bg-background text-foreground max-md:text-base"
        />
      ) : (
        <Input
          {...controlProps}
          autoComplete="off"
          className="bg-background text-foreground max-md:h-11 max-md:text-base"
        />
      )}
      <div className="flex items-start justify-between gap-3">
        <FieldError id={ids.error} className="flex-1">
          {message}
        </FieldError>
        <CharCounter id={ids.count} length={length} max={rule.maxLength} />
      </div>
    </Field>
  )
}
