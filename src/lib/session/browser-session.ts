import { createSessionStore, type StorageLike } from "./session-store"

function sessionStorageOrNull(): StorageLike | null {
  try {
    return window.sessionStorage
  } catch {
    // Reading the property throws when site data is blocked; run without it.
    return null
  }
}

/** This tab's reload-recovery store (cleared when the tab closes). */
export const browserSession = createSessionStore(sessionStorageOrNull())
