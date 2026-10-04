import { useEffect, useState } from "react"

const TICK_MS = 1000

/**
 * Whole seconds since a server start timestamp, refreshed once a second.
 * Counting from the server's time (not from mount) keeps the number true
 * after a reload; clock skew is clamped so it never shows a negative value.
 * Remount (e.g. `key` by request ID) for a new start time.
 */
export function useElapsedSeconds(startedAt: string): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [])

  const startedMs = Date.parse(startedAt)
  if (Number.isNaN(startedMs)) return 0
  return Math.max(0, Math.floor((now - startedMs) / 1000))
}
