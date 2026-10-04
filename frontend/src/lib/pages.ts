export type PageId = "create" | "inspiration"

export const DEFAULT_PAGE: PageId = "create"

const PAGE_IDS: readonly PageId[] = ["create", "inspiration"]

// "#/page" (not "#page") so the hash never matches an element id and the
// browser does not jump-scroll when navigating.
const HASH_PREFIX = "#/"

export function pageHref(page: PageId): string {
  return `${HASH_PREFIX}${page}`
}

/** Maps a `location.hash` value to a known page, falling back to the default. */
export function parsePageHash(hash: string): PageId {
  const candidate = hash.startsWith(HASH_PREFIX)
    ? hash.slice(HASH_PREFIX.length)
    : ""
  return PAGE_IDS.find((page) => page === candidate) ?? DEFAULT_PAGE
}
