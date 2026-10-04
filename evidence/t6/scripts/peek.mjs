// Quick look: fresh load at a viewport/locale, screenshot of the top of the
// Create post page and of the Inspiration page, plus overflow and console.
// Usage: node peek.mjs <1440|768|390> <uz|ru> [tag]
import { APP, launch, openApp, overflow, shot } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = process.argv[4] ?? `peek-${width}-${locale}`
const browser = await launch()
const report = { tag }
try {
  const { page, log } = await openApp(browser, { width, locale })
  report.create = await shot(page, `${tag}-create.png`, false)
  report.createFull = await shot(page, `${tag}-create-full.png`, true)
  report.createOverflowPx = await overflow(page)
  await page.goto(APP + "#/inspiration")
  await page.waitForTimeout(400)
  report.inspiration = await shot(page, `${tag}-inspiration.png`, false)
  report.inspirationOverflowPx = await overflow(page)
  report.console = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
