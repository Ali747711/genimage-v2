import { useLayoutEffect, useRef, type RefObject } from "react"

import {
  CharCounter,
  useBriefTextField,
} from "@/components/create-post/brief-text-field"
import { AddImageMenu } from "@/components/create-post/composer-menu"
import { ComposerChips } from "@/components/create-post/composer-chips"
import {
  ComposerNotice,
  InvalidSummary,
  SendButton,
} from "@/components/create-post/send-button"
import { useLocale } from "@/components/locale-provider"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/components/ui/input-group"

const NOTICE_ID = "composer-notice"

/**
 * Grows the textarea with its content where `field-sizing: content` is not
 * supported (Safari); the CSS property does it natively elsewhere.
 */
function useAutoGrow(
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string
) {
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    if (typeof CSS !== "undefined" && CSS.supports("field-sizing", "content")) {
      return
    }
    element.style.height = "auto"
    element.style.height = `${element.scrollHeight}px`
  }, [ref, value])
}

/**
 * The creative instructions as a pill composer under the canvas: image chips
 * on top, the textarea, then "+" (add or replace an image), the paid notice
 * and the round send button. Enter never submits: there is no <form> and no
 * key handler, so only the send button can start a generation.
 */
export function Composer() {
  const { t } = useLocale()
  const field = useBriefTextField("creativeInstructions")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  useAutoGrow(textareaRef, field.value)

  return (
    <Field data-invalid={field.error ? true : undefined} className="gap-2">
      <div className="flex items-end justify-between gap-3 px-1">
        <FieldLabel htmlFor={field.id} className="text-xs">
          {field.copy.label}
        </FieldLabel>
        {/* The help doubles as the placeholder; kept for AT once text exists.
            Inside this row on purpose: as a direct child of Field, the
            field's `[&>.sr-only]:w-auto` would undo sr-only's 1px width and
            the nowrap text would overflow the viewport on phones. */}
        <FieldDescription id={field.ids.help} className="sr-only">
          {field.copy.help}
        </FieldDescription>
        <CharCounter
          id={field.ids.count}
          length={field.length}
          max={field.rule.maxLength}
        />
      </div>

      <InputGroup className="rounded-3xl border-border bg-background px-1.5 py-1.5 shadow-composer has-data-[align=block-end]:rounded-3xl has-data-[align=block-start]:rounded-3xl has-[textarea]:rounded-3xl">
        <InputGroupAddon
          align="block-start"
          aria-label={t.composer.attachments}
          className="cursor-default flex-wrap gap-1.5 px-1.5 pt-1 pb-0"
        >
          <ComposerChips />
        </InputGroupAddon>

        <InputGroupTextarea
          ref={textareaRef}
          {...field.controlProps}
          rows={1}
          placeholder={field.copy.help}
          // 16px on touch layouts stops iOS from zooming into the field;
          // typed text stays neutral when the Field turns its labels red.
          className="max-h-48 min-h-10 px-2.5 py-2 text-sm/relaxed text-foreground max-md:min-h-11 max-md:text-base"
        />

        <InputGroupAddon
          align="block-end"
          className="cursor-default items-end gap-2 px-1 pt-0 pb-0"
        >
          <AddImageMenu />
          <ComposerNotice id={NOTICE_ID} />
          <SendButton describedBy={NOTICE_ID} />
        </InputGroupAddon>
      </InputGroup>

      <div className="flex flex-col gap-1 px-1">
        <FieldError id={field.ids.error}>{field.message}</FieldError>
        <InvalidSummary />
      </div>
    </Field>
  )
}
