import { useLayoutEffect, type RefObject } from "react"

/** Height of one implicit grid row; smaller means tighter packing. */
const ROW_UNIT_PX = 4

/**
 * Masonry on a plain CSS grid, keeping strict row-major order: every tile
 * marked `data-masonry-tile` is pinned to the column its DOM index implies
 * and spans as many fixed-height rows (`grid-auto-rows`) as its own height
 * needs. Grid auto-placement then never puts a tile higher or further left
 * than the one before it, so the DOM order, the visual reading order and the
 * arrow-key order of a radio group all stay the same while the columns still
 * pack like a masonry. Tiles are re-measured whenever their size changes
 * (column width, image aspect ratio, caption language).
 */
export function useMasonry(gridRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid) return

    const tiles = () =>
      Array.from(grid.querySelectorAll<HTMLElement>("[data-masonry-tile]"))

    const place = () => {
      const style = getComputedStyle(grid)
      const rowGap = parseFloat(style.rowGap) || 0
      const columns = style.gridTemplateColumns.split(" ").length
      tiles().forEach((tile, index) => {
        // Tiles align to the start of their span, so measuring their own
        // height never includes the span and cannot feed back into itself.
        const height = tile.getBoundingClientRect().height
        const rows = Math.ceil((height + rowGap) / (ROW_UNIT_PX + rowGap))
        tile.style.gridColumnStart = String((index % columns) + 1)
        tile.style.gridRowEnd = `span ${Math.max(1, rows)}`
      })
    }

    place()
    const observer = new ResizeObserver(place)
    observer.observe(grid)
    tiles().forEach((tile) => observer.observe(tile))
    return () => observer.disconnect()
  }, [gridRef])
}
