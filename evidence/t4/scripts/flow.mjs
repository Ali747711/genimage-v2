// Main connected flow at one viewport/locale:
// upload product → gallery pick (→ uploaded inspiration on uz runs) → brief →
// double-click Generate → stages → completed → download → copy prompt.
// Usage: node flow.mjs <1440|768|390> <uz|ru>
import { EVIDENCE, T, fillBrief, launch, openApp, overflow, pickGallery, pngSize, posts, shot, uploadProduct, waitActive, waitSettled, waitUploaded, INPUTS } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = `t4-flow-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
try {
  const { page, log } = await openApp(browser, { width, locale, permissions: ["clipboard-read", "clipboard-write"] })
  report.loadedShot = await shot(page, `${tag}-01-loaded.png`, false)

  await uploadProduct(page)
  await waitUploaded(page, 1)
  const before = log.requests.length
  await pickGallery(page, locale)
  report.requestsForGalleryPick = log.requests.slice(before).length
  report.galleryShot = await shot(page, `${tag}-02-gallery-pick.png`, false)
  if (locale === "uz") {
    await page.locator("input[type=file]").nth(1).setInputFiles(INPUTS + "inspiration.jpg")
    await waitUploaded(page, 2)
  }
  report.assetUploads = posts(log, "/api/assets").map((r) => ({ origin: r.origin }))
  report.assetUploadStatuses = log.responses.filter((r) => r.path === "/api/assets").map((r) => r.status)

  await fillBrief(page)
  await page.getByRole("button", { name: t.generate, exact: true }).dblclick()
  await waitActive(page)
  report.activeShot = await shot(page, `${tag}-03-active.png`, false)
  await waitSettled(page)
  await page.waitForFunction((done) => [...document.querySelectorAll('[role="status"]')].some((n) => n.textContent === done), t.done, { timeout: 5000 })
  await page.locator("#result-heading").scrollIntoViewIfNeeded()
  report.completedShot = await shot(page, `${tag}-04-completed.png`)
  report.preview = await page.evaluate(() => {
    const img = document.querySelector('section[aria-labelledby="result-heading"] figure img')
    return { natural: `${img.naturalWidth}x${img.naturalHeight}`, shown: `${img.clientWidth}x${img.clientHeight}`, objectFit: getComputedStyle(img).objectFit }
  })
  report.meta = await page.locator('dl[aria-label]').first().innerText()
  report.generationPosts = posts(log).length
  report.generationPostStatuses = log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status)
  report.sentBody = JSON.parse(posts(log)[0]?.body ?? "null")

  // Read-only actions: download and copy must not POST anything.
  const postsBefore = log.requests.filter((r) => r.method === "POST").length
  const link = page.locator('section[aria-labelledby="result-heading"] a[download]').first()
  report.downloadHref = await link.getAttribute("href")
  const [download] = await Promise.all([page.waitForEvent("download"), link.click()])
  const saved = `${EVIDENCE}downloads/${tag}-${download.suggestedFilename()}`
  await download.saveAs(saved)
  report.download = { file: saved.replace(EVIDENCE, ""), ...pngSize(saved) }
  await page.getByRole("button", { name: t.promptToggle }).click()
  await page.getByRole("button", { name: t.copy }).click()
  await page.waitForTimeout(300)
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  report.copyMatchesPrompt = clip === (await page.locator('pre[role="region"]').innerText())
  report.copiedChars = clip.length
  report.promptShot = await shot(page, `${tag}-05-prompt-copied.png`, false)
  report.postsDuringReadCopyDownload = log.requests.filter((r) => r.method === "POST").length - postsBefore
  report.horizontalOverflowPx = await overflow(page)
  report.consoleErrors = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
