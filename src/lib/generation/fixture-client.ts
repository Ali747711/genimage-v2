import type {
  ActiveStage,
  Generation,
  GenerationClient,
  GenerationFailure,
  Readiness,
  SubmitRefusal,
} from "./types"

/**
 * Fixture driver for T1b: walks a request through the real stage names with
 * timers and finishes with a static sample image. No network, no OpenAI.
 * Every record it creates has `source: "fixture"` so the UI labels it.
 */

const FIXTURE_OUTPUT = {
  url: "/fixtures/fixture-poster.jpg",
  downloadUrl: "/fixtures/fixture-poster.jpg",
  fileName: "genimage-fixture-sample.jpg",
  width: 1122,
  height: 1402,
} as const

const FIXTURE_SETTINGS = {
  model: "fixture",
  size: "1122×1402",
  quality: null,
  format: "JPEG",
} as const

export const FIXTURE_PROMPT = `FIXTURE SAMPLE — this text was not produced by the prompt model.

Create a complete 4:5 Instagram advertisement for the seller's perfume. Image 1 is the authoritative product reference; image 2 supplies a pink editorial composition with roses and soft window light. Adapt that idea using a blush-pink palette and glass reflections. Preserve the bottle silhouette, cap and label layout. Arrange one bottle held in a hand with physically plausible shadows, highlights and reflections. Render only this new promotional copy: "Radiant Pink", as a large serif headline at the top. Do not import the reference's branding or claims. Finish as a bright, high-key beauty editorial photograph.`

/** Stage durations; short so layout review is quick, not realistic. */
const TIMELINE: readonly { stage: ActiveStage; afterMs: number }[] = [
  { stage: "preparing_prompt", afterMs: 0 },
  { stage: "generating_image", afterMs: 1600 },
  { stage: "saving_result", afterMs: 4200 },
]
const COMPLETE_AFTER_MS = 5400

function newId(): string {
  return `fixture-${crypto.randomUUID()}`
}

function baseRecord(startedAt: string): Generation {
  return {
    id: newId(),
    source: "fixture",
    status: "preparing_prompt",
    startedAt,
    durationMs: null,
    prompt: null,
    settings: FIXTURE_SETTINGS,
    output: null,
    error: null,
  }
}

function completedRecord(startedAt: string, durationMs: number): Generation {
  return {
    ...baseRecord(startedAt),
    status: "completed",
    durationMs,
    prompt: FIXTURE_PROMPT,
    output: FIXTURE_OUTPUT,
  }
}

export const fixtureClient: GenerationClient = {
  mode: "fixture",
  readiness: "ready",
  start(_input, onEvent) {
    const startedMs = Date.now()
    const initial = baseRecord(new Date(startedMs).toISOString())
    const timers = TIMELINE.map(({ stage, afterMs }) =>
      window.setTimeout(() => {
        // The prompt exists once preparation is done, as in the real flow.
        const prompt = stage === "preparing_prompt" ? null : FIXTURE_PROMPT
        onEvent({
          type: "update",
          generation: { ...initial, status: stage, prompt },
        })
      }, afterMs)
    )
    timers.push(
      window.setTimeout(() => {
        onEvent({
          type: "update",
          generation: {
            ...completedRecord(initial.startedAt, Date.now() - startedMs),
            id: initial.id,
          },
        })
      }, COMPLETE_AFTER_MS)
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  },
}

/** A snapshot the dev switcher can apply instantly. */
export interface FixtureScenario {
  latest: Generation | null
  lastSuccess: Generation | null
  refusal: SubmitRefusal | null
  readiness: Readiness
}

export type FixtureScenarioId =
  | "empty"
  | "active"
  | "completed"
  | "failed"
  | "failed_after_success"
  | "failed_refused"
  | "failed_billing"
  | "interrupted"
  | "busy"
  | "not_configured"

function secondsAgo(seconds: number): string {
  return new Date(Date.now() - seconds * 1000).toISOString()
}

function failedRecord(
  error: GenerationFailure,
  durationMs: number
): Generation {
  return {
    ...baseRecord(secondsAgo(Math.ceil(durationMs / 1000) + 3)),
    status: "failed",
    durationMs,
    // The prompt is saved once preparation succeeds, even if the image fails.
    prompt: error.stage === "preparing_prompt" ? null : FIXTURE_PROMPT,
    error,
  }
}

/** Built on demand so timestamps are relative to the moment of switching. */
export function buildFixtureScenario(id: FixtureScenarioId): FixtureScenario {
  const success = completedRecord(secondsAgo(300), 48_000)
  const idle = { latest: null, lastSuccess: null, refusal: null }
  switch (id) {
    case "empty":
      return { ...idle, readiness: "ready" }
    case "active":
      return {
        ...idle,
        latest: {
          ...baseRecord(secondsAgo(37)),
          status: "generating_image",
          prompt: FIXTURE_PROMPT,
        },
        readiness: "ready",
      }
    case "completed":
      return {
        ...idle,
        latest: success,
        lastSuccess: success,
        readiness: "ready",
      }
    case "failed":
    case "failed_after_success":
      // Timed out mid-image: the provider may still have billed the call.
      return {
        latest: failedRecord(
          {
            stage: "generating_image",
            kind: "timeout",
            outcomeUnknown: true,
            mayChargeAgain: true,
          },
          92_000
        ),
        lastSuccess: id === "failed_after_success" ? success : null,
        refusal: null,
        readiness: "ready",
      }
    case "failed_refused":
      // Safety refusal on the image call; the prompt call was already billed.
      return {
        latest: failedRecord(
          {
            stage: "generating_image",
            kind: "refused",
            outcomeUnknown: false,
            mayChargeAgain: true,
          },
          21_000
        ),
        lastSuccess: success,
        refusal: null,
        readiness: "ready",
      }
    case "failed_billing":
      // Rejected before any billable work completed.
      return {
        latest: failedRecord(
          {
            stage: "preparing_prompt",
            kind: "billing_or_quota",
            outcomeUnknown: false,
            mayChargeAgain: false,
          },
          2_000
        ),
        lastSuccess: null,
        refusal: null,
        readiness: "ready",
      }
    case "interrupted":
      return {
        latest: {
          ...baseRecord(secondsAgo(600)),
          status: "interrupted",
          prompt: FIXTURE_PROMPT,
        },
        lastSuccess: success,
        refusal: null,
        readiness: "ready",
      }
    case "busy":
      return {
        ...idle,
        lastSuccess: success,
        latest: success,
        refusal: "busy",
        readiness: "ready",
      }
    case "not_configured":
      return { ...idle, readiness: "not_configured" }
  }
}
