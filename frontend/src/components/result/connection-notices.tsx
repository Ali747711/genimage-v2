import type { ReactNode } from "react"
import {
  AlertCircleIcon,
  Cancel01Icon,
  Refresh01Icon,
  SentIcon,
  Unlink01Icon,
  WifiDisconnected01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { useCreatePost } from "@/components/create-post/create-post-provider"
import { useLocale } from "@/components/locale-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { SubmitNotice } from "@/lib/generation/state"
import type { Messages } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** A button row under the alert text (second grid column, beside the icon). */
function NoticeAction({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn("col-start-2 pt-2", className)}>{children}</div>
}

/** Read-only: re-reads server state; it never sends a generation request. */
function ReconnectButton() {
  const { t } = useLocale()
  const copy = t.result.connection
  const { generation } = useCreatePost()
  const busy = generation.reconnecting

  return (
    <Button
      variant="outline"
      size="sm"
      className="aria-disabled:opacity-50 max-md:h-11"
      disabled={busy}
      focusableWhenDisabled
      onClick={generation.reconnect}
    >
      {busy ? (
        <Spinner data-icon="inline-start" role="presentation" aria-hidden />
      ) : (
        // A solid arc: the dashed RefreshIcon reads like a loading spinner.
        <HugeiconsIcon
          icon={Refresh01Icon}
          strokeWidth={2}
          data-icon="inline-start"
          aria-hidden
        />
      )}
      {busy ? copy.reconnecting : copy.reconnect}
    </Button>
  )
}

/** The first read of the local API failed: nothing can be generated yet. */
export function UnreachableNotice() {
  const { t } = useLocale()
  const copy = t.result.connection
  return (
    <Alert role="status">
      <HugeiconsIcon icon={WifiDisconnected01Icon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.unreachableTitle}</AlertTitle>
      <AlertDescription>{copy.unreachableBody}</AlertDescription>
      <NoticeAction>
        <ReconnectButton />
      </NoticeAction>
    </Alert>
  )
}

/** Status polling gave up after repeated failures mid-request. */
export function ConnectionLostNotice() {
  const { t } = useLocale()
  const copy = t.result.connection
  return (
    <Alert role="alert">
      <HugeiconsIcon icon={Unlink01Icon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.lostTitle}</AlertTitle>
      <AlertDescription>{copy.lostBody}</AlertDescription>
      <NoticeAction>
        <ReconnectButton />
      </NoticeAction>
    </Alert>
  )
}

/**
 * The POST got no confirmation. Resend uses the same key and body, so the
 * server either returns the request it already has or creates it. Discard
 * forgets it and re-reads the server state (GETs only). Generate stays off
 * until one of the two is chosen.
 */
export function UnconfirmedNotice() {
  const { t } = useLocale()
  const copy = t.result.unconfirmed
  const { generation, retrySend } = useCreatePost()
  const sending = generation.isActive

  return (
    <Alert role="alert">
      <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription>{copy.body}</AlertDescription>
      <NoticeAction className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className="aria-disabled:opacity-50 max-md:h-11"
          disabled={!generation.canRetrySend}
          focusableWhenDisabled
          onClick={retrySend}
        >
          {sending ? (
            <Spinner data-icon="inline-start" role="presentation" aria-hidden />
          ) : (
            <HugeiconsIcon
              icon={SentIcon}
              strokeWidth={2}
              data-icon="inline-start"
              aria-hidden
            />
          )}
          {copy.action}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="aria-disabled:opacity-50 max-md:h-11"
          disabled={sending || generation.reconnecting}
          focusableWhenDisabled
          onClick={generation.discardPending}
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            strokeWidth={2}
            data-icon="inline-start"
            aria-hidden
          />
          {copy.discard}
        </Button>
      </NoticeAction>
    </Alert>
  )
}

const SELLER_FIELDS = {
  productName: "productName",
  productDetails: "offerDetails",
  exactText: "exactText",
  creativeInstructions: "creativeInstructions",
  posterLanguage: "posterLanguage",
} as const

function isSellerField(name: string): name is keyof typeof SELLER_FIELDS {
  return Object.hasOwn(SELLER_FIELDS, name)
}

/** Form labels for the server's field paths; unknown paths are skipped. */
function fieldLabels(fields: readonly string[], t: Messages): string[] {
  const labels = fields.map((field) => {
    const [head, name = ""] = field.split(".")
    if (head === "productAssetId") return t.form.product.title
    if (head === "inspiration") return t.form.inspiration.title
    if (head === "seller" && isSellerField(name)) {
      return t.form.fields[SELLER_FIELDS[name]].label
    }
    return null
  })
  return [...new Set(labels.filter((label): label is string => !!label))]
}

type RejectedNoticeValue = Extract<SubmitNotice, { kind: "rejected" }>

/** The server answered and refused the request; nothing was created. */
export function RejectedNotice({ notice }: { notice: RejectedNoticeValue }) {
  const { t } = useLocale()
  const copy = t.result.rejected
  const labels = fieldLabels(notice.fields, t)

  return (
    <Alert variant="destructive" role="alert">
      <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      {/* Plain foreground text keeps the explanation at AA contrast. */}
      <AlertDescription className="flex flex-col gap-1 text-foreground!">
        <span>{copy.reasons[notice.reason]}</span>
        {labels.length > 0 && <span>{copy.fields(labels.join(", "))}</span>}
      </AlertDescription>
    </Alert>
  )
}
