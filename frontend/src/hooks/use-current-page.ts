import { useSyncExternalStore } from "react"

import { parsePageHash, type PageId } from "@/lib/pages"

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

function getHash(): string {
  return window.location.hash
}

/**
 * Current page derived from `location.hash`, so a reload keeps the page and
 * plain `<a href="#/…">` links drive navigation without a router dependency.
 */
export function useCurrentPage(): PageId {
  const hash = useSyncExternalStore(subscribe, getHash, () => "")
  return parsePageHash(hash)
}
