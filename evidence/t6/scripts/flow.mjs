// Main connected flow at one viewport/locale:
// upload product → gallery pick (→ uploaded inspiration on uz runs) → brief →
// double-click send → stages → completed → download (in-page fetch + save) →
// copy prompt. Read/copy/download must send 0 POSTs.
// Usage: node flow.mjs <1440|768|390> <uz|ru>
import { EVIDENCE, T, allPosts, fillBrief, launch, openApp, overflow, pickGallery, pngSize, posts, sendButton, shot, smallTargets, uploadInspiration, uploadProduct, waitActive, waitApiIdle, waitSettled, waitUploaded } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = `flow-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
try {
  await waitApiIdle()
  const { page, log } = await openApp(browser, { width, locale, permissions: ["clipboard-read", "clipboard-write"] })
  report.loadedShot = await shot(page, `${tag}-01-loaded.png`, false)

  await uploadProduct(page)
  await waitUploaded(page, 1)
  const before = log.requests.length
  await pickGallery(page, locale)
  report.requestsForGalleryPick = log.requests.slice(before).length
  report.galleryShot = await shot(page, `${tag}-02-gallery-pick.png`, false)
  if (locale === "uz") {
    await uploadInspiration(page)
    await waitUploaded(page, 2)
  }
  report.assetUploadStatuses = log.responses.filter((r) => r.path === "/api/assets").map((r) => r.status)
  report.chips = await page.evaluate(() => [...document.querySelectorAll('[data-slot="input-group-addon"][data-align="block-start"] button')].map((b) => b.textContent.trim()))

  await fillBrief(page)
  report.filledShot = await shot(page, `${tag}-03-filled.png`, true)
  await sendButton(page, locale).dblclick()
  await waitActive(page)
  report.activeShot = await shot(page, `${tag}-04-active.png`, false)
  report.timerText = await page.locator('[role="timer"]').innerText()
  await waitSettled(page)
  await page.waitForFunction((done) => [...document.querySelectorAll('[role="status"]')].some((n) => n.textContent === done), t.done, { timeout: 5000 })
  report.completedShot = await shot(page, `${tag}-05-completed.png`, false)
  report.completedFullShot = await shot(page, `${tag}-05-completed-full.png`, true)
  report.preview = await page.evaluate(() => {
    const img = document.querySelector('section[aria-labelledby="result-heading"] figure img')
    const frame = img.closest(".aspect-\\[4\\/5\\]") ?? img.parentElement
    return { natural: `${img.naturalWidth}x${img.naturalHeight}`, shown: `${img.clientWidth}x${img.clientHeight}`, frame: `${frame.clientWidth}x${frame.clientHeight}`, objectFit: getComputedStyle(img).objectFit }
  })
  report.meta = await page.locator('dl[aria-label]').first().innerText()
  report.toolbar = await page.evaluate(() => [...document.querySelectorAll("header a, header button")].map((n) => n.textContent.trim()).filter(Boolean))
  report.generationPosts = posts(log).length
  report.generationPostStatuses = log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status)
  report.sentBody = JSON.parse(posts(log)[0]?.body ?? "null")

  // Read-only actions: download and copy must not POST anything.
  const postsBefore = allPosts(log).length
  const link = page.getByRole("link", { name: t.download }).first()
  report.downloadHref = await link.getAttribute("href")
  report.downloadFetch = await page.evaluate(async (href) => {
    const res = await fetch(href)
    const blob = await res.blob()
    return { status: res.status, type: res.headers.get("content-type"), disposition: res.headers.get("content-disposition"), bytes: blob.size }
  }, report.downloadHref)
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
  report.promptShot = await shot(page, `${tag}-06-prompt-copied.png`, true)
  report.postsDuringReadCopyDownload = allPosts(log).length - postsBefore
  report.horizontalOverflowPx = await overflow(page)
  if (width === 390) report.smallTargets = await smallTargets(page)
  report.consoleErrors = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
