import { useCallback, useEffect, useRef, useState } from "react"

import type { FixtureScenario } from "@/lib/generation/fixture-client"
import {
  isActiveStage,
  type Generation,
  type GenerationClient,
  type GenerationEvent,
  type GenerationInput,
  type Readiness,
  type SubmitRefusal,
} from "@/lib/generation/types"
import { toResultView, type ResultView } from "@/lib/generation/view"

/** Mirrors `GET /api/generations/latest` plus client-side submit feedback. */
interface GenerationState {
  latest: Generation | null
  lastSuccess: Generation | null
  refusal: SubmitRefusal | null
  readiness: Readiness
}

export interface GenerationController {
  mode: GenerationClient["mode"]
  readiness: Readiness
  refusal: SubmitRefusal | null
  view: ResultView
  isActive: boolean
  /** Returns false when the request was not sent (already running, disabled). */
  start: (input: GenerationInput) => boolean
  /** Dev-only: replaces the whole state with a fixture snapshot. */
  applyScenario: (scenario: FixtureScenario) => void
}

function isRunning(generation: Generation | null): boolean {
  return generation !== null && isActiveStage(generation.status)
}

export function useGeneration(client: GenerationClient): GenerationController {
  const [state, setState] = useState<GenerationState>(() => ({
    latest: null,
    lastSuccess: null,
    refusal: null,
    readiness: client.readiness,
  }))
  const stopRef = useRef<(() => void) | null>(null)
  // Set synchronously on submit so a double click cannot send two requests
  // before React re-renders the disabled button.
  const inFlightRef = useRef(false)

  useEffect(() => () => stopRef.current?.(), [])

  const handleEvent = useCallback((event: GenerationEvent) => {
    if (event.type === "refused") {
      inFlightRef.current = false
      setState((current) => ({
        ...current,
        refusal: event.reason,
        readiness:
          event.reason === "not_configured"
            ? "not_configured"
            : current.readiness,
      }))
      return
    }
    const { generation } = event
    inFlightRef.current = isRunning(generation)
    setState((current) => ({
      ...current,
      latest: generation,
      lastSuccess:
        generation.status === "completed" ? generation : current.lastSuccess,
    }))
  }, [])

  const start = useCallback(
    (input: GenerationInput) => {
      if (inFlightRef.current || state.readiness === "not_configured") {
        return false
      }
      inFlightRef.current = true
      stopRef.current?.()
      setState((current) => ({ ...current, refusal: null }))
      stopRef.current = client.start(input, handleEvent)
      return true
    },
    [client, handleEvent, state.readiness]
  )

  const applyScenario = useCallback((scenario: FixtureScenario) => {
    stopRef.current?.()
    stopRef.current = null
    inFlightRef.current = isRunning(scenario.latest)
    setState(scenario)
  }, [])

  return {
    mode: client.mode,
    readiness: state.readiness,
    refusal: state.refusal,
    view: toResultView(state.latest, state.lastSuccess),
    isActive: isRunning(state.latest),
    start,
    applyScenario,
  }
}
