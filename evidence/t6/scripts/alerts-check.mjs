// A refused run at desktop width: the failure alert must sit between the
// result heading and the frame (visible right where Generate scrolled to).
// Usage: node alerts-check.mjs <uz|ru> [width]
import { fillBrief, launch, openApp, pickGallery, posts, sendButton, shot, uploadProduct, waitActive, waitApiIdle, waitSettled, waitUploaded } from "./lib.mjs"
const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `alerts-${width}-${locale}`
const browser = await launch()
const report = { tag }
try {
  await waitApiIdle()
  const { page, log } = await openApp(browser, { width, locale })
  await uploadProduct(page); await waitUploaded(page, 1)
  await pickGallery(page, locale, 2)
  await fillBrief(page, { instructions: "Pink scene [fixture:refused]" })
  await sendButton(page, locale).click()
  // The first poll must render a stage before "settled" means anything.
  await waitActive(page)
  await waitSettled(page, 30000)
  await page.waitForTimeout(400)
  report.posts = posts(log).length
  report.layout = await page.evaluate(() => {
    const top = (sel) => Math.round(document.querySelector(sel)?.getBoundingClientRect().top ?? NaN)
    return { heading: top("#result-heading"), alert: top('section[aria-labelledby="result-heading"] [role="alert"]'), frame: top('section[aria-labelledby="result-heading"] .aspect-\\[4\\/5\\]'), viewportH: window.innerHeight, alertText: document.querySelector('[role="alert"]')?.innerText.split("\n")[0] }
  })
  report.shot = await shot(page, `${tag}-refused.png`, false)
  report.console = log.console
} finally { await browser.close(); console.log(JSON.stringify(report, null, 2)) }
