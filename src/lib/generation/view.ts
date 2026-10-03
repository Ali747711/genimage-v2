import { isActiveStage, type Generation } from "./types"

/**
 * What the result region shows. `previous` is the last completed generation
 * when it differs from the latest one: it stays visible and downloadable
 * while a new request runs, fails or is interrupted (PRD §5.3).
 */
export type ResultView =
  | { kind: "empty" }
  | { kind: "active"; generation: Generation; previous: Generation | null }
  | { kind: "completed"; generation: Generation }
  | { kind: "failed"; generation: Generation; previous: Generation | null }
  | { kind: "interrupted"; generation: Generation; previous: Generation | null }

export function toResultView(
  latest: Generation | null,
  lastSuccess: Generation | null
): ResultView {
  if (!latest) {
    return lastSuccess
      ? { kind: "completed", generation: lastSuccess }
      : { kind: "empty" }
  }
  const previous =
    lastSuccess && lastSuccess.id !== latest.id ? lastSuccess : null
  if (isActiveStage(latest.status)) {
    return { kind: "active", generation: latest, previous }
  }
  switch (latest.status) {
    case "completed":
      return { kind: "completed", generation: latest }
    case "failed":
      return { kind: "failed", generation: latest, previous }
    case "interrupted":
      return { kind: "interrupted", generation: latest, previous }
  }
}
