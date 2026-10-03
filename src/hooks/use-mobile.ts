import * as React from "react"

const MOBILE_BREAKPOINT = 768
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function subscribe(onChange: () => void): () => void {
  const mql = window.matchMedia(MOBILE_QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

function getIsMobile(): boolean {
  return window.matchMedia(MOBILE_QUERY).matches
}

// useSyncExternalStore instead of the stock effect + setState version: same
// breakpoint and return value, but it satisfies react-hooks/set-state-in-effect
// and reports the correct value on the very first render.
export function useIsMobile(): boolean {
  return React.useSyncExternalStore(subscribe, getIsMobile, () => false)
}
