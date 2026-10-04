// Heading order on Create post: the page h1 must come first in the DOM,
// then the panel h2 with h3 sections, then the result h2. Below lg the
// header must also sit visually above the panel. Screenshot per run.
// Usage: node fix-heading.mjs <1440|768|390> <uz|ru>
import { launch, openApp, overflow, shot } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = `fix-heading-${width}-${locale}`
const browser = await launch()
const report = { tag }
try {
  const { page, log } = await openApp(browser, { width, locale })
  report.headings = await page.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3")]
      .filter((h) => h.getClientRects().length > 0)
      .map((h) => `${h.tagName.toLowerCase()}: ${h.textContent.trim().replace(/\s+/g, " ").slice(0, 40)}`)
  )
  report.firstHeadingIsH1 = report.headings[0]?.startsWith("h1")
  report.h1Count = report.headings.filter((h) => h.startsWith("h1")).length
  report.domOrder = await page.evaluate(() => {
    const header = document.querySelector("main header")
    const panel = document.querySelector("main aside")
    const stage = document.querySelector('section[aria-labelledby="result-heading"]')
    const before = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    const top = (n) => Math.round(n.getBoundingClientRect().top)
    const left = (n) => Math.round(n.getBoundingClientRect().left)
    return { headerBeforePanel: before(header, panel), panelBeforeStage: before(panel, stage), tops: { header: top(header), panel: top(panel), stage: top(stage) }, lefts: { header: left(header), panel: left(panel), stage: left(stage) } }
  })
  report.overflowPx = await overflow(page)
  report.shot = await shot(page, `${tag}.png`, false)
  report.consoleErrors = log.console
} catch (error) {
  report.error = String(error).split("\n")[0]
} finally {
  await browser.close()
  console.log(JSON.stringify(report, null, 2))
}
