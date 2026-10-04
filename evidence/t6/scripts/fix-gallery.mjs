// Gallery masonry: DOM order must be the visual row-major order (column
// index never decreases within a row, rows advance), images stay uncropped,
// and Right/Down from the first tile land on the visually adjacent tile.
// Also checks the same grid inside the gallery Dialog on Create post.
// Usage: node fix-gallery.mjs <1440|768|390> <uz|ru>
import { APP, T, launch, openApp, overflow, shot } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = `fix-gallery-${width}-${locale}`
const browser = await launch()
const report = { tag }

const tilesIn = (scopeSelector) => (sel) => {
  const scope = document.querySelector(sel)
  const tiles = [...scope.querySelectorAll("[data-masonry-tile]")]
  const lefts = [...new Set(tiles.map((t) => Math.round(t.getBoundingClientRect().left)))].sort((a, b) => a - b)
  return tiles.map((t, i) => {
    const r = t.getBoundingClientRect()
    const img = t.querySelector("img")
    return { i, label: t.querySelector('[data-slot="field-label"]')?.textContent.trim(), col: lefts.indexOf(Math.round(r.left)), top: Math.round(r.top + scope.scrollTop), h: Math.round(r.height), span: t.style.gridRowEnd, uncropped: Math.abs(img.clientWidth / img.clientHeight - img.width / img.height) < 0.02 }
  })
}
/** Strict row-major: each next tile is to the right and not higher, or starts a new row at column 0 lower down. */
const rowMajor = (tiles) => tiles.every((t, i) => i === 0 || (t.col === tiles[i - 1].col + 1 && t.top >= tiles[i - 1].top) || (t.col === 0 && t.top > tiles[i - 1].top))
const focusedLabel = () => { const a = document.activeElement; return a.getAttribute("aria-labelledby") ? document.getElementById(a.getAttribute("aria-labelledby"))?.textContent.trim() : null }

try {
  const { page, log } = await openApp(browser, { width, locale })
  await page.goto(APP + "#/inspiration")
  await page.waitForTimeout(600)
  const tiles = await page.evaluate(tilesIn(), '[data-slot="radio-group"]')
  report.page = { tiles: tiles.map((t) => `${t.i}:${t.label} col${t.col} top${t.top} h${t.h} ${t.span}`), rowMajor: rowMajor(tiles), allUncropped: tiles.every((t) => t.uncropped), columns: 1 + Math.max(...tiles.map((t) => t.col)) }
  await page.getByRole("radio").first().focus()
  await page.keyboard.press("ArrowRight")
  const right = await page.evaluate(focusedLabel)
  await page.getByRole("radio").first().focus()
  await page.keyboard.press("ArrowDown")
  const down = await page.evaluate(focusedLabel)
  report.page.fromFirst = { right: `${right} (DOM #${tiles.findIndex((t) => t.label === right)})`, down: `${down} (DOM #${tiles.findIndex((t) => t.label === down)})` }
  report.page.overflowPx = await overflow(page)
  report.page.shot = await shot(page, `${tag}.png`, false)

  // The same grid inside the Create post picker dialog.
  await page.goto(APP + "#/create")
  await page.waitForTimeout(400)
  const galleryButton = page.getByRole("button", { name: T[locale].gallery }).first()
  if (!(await galleryButton.isVisible().catch(() => false))) {
    const trigger = page.locator('h3 > button[aria-expanded="false"]', { hasText: /Ilhom|Референс/ })
    if (await trigger.count()) await trigger.first().click()
  }
  await galleryButton.click()
  await page.getByRole("dialog").waitFor()
  await page.waitForTimeout(400)
  const dialogTiles = await page.evaluate(tilesIn(), '[role="dialog"] [data-slot="radio-group"]')
  report.dialog = { rowMajor: rowMajor(dialogTiles), allUncropped: dialogTiles.every((t) => t.uncropped), columns: 1 + Math.max(...dialogTiles.map((t) => t.col)) }
  await page.getByRole("dialog").getByRole("radio").first().focus()
  await page.keyboard.press("ArrowRight")
  report.dialog.rightFromFirst = await page.evaluate(focusedLabel)
  report.dialog.shot = await shot(page, `${tag}-dialog.png`, false)
  report.consoleErrors = log.console
} catch (error) {
  report.error = String(error).split("\n")[0]
} finally {
  await browser.close()
  console.log(JSON.stringify(report, null, 2))
}
