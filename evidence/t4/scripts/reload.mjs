// Reload mid-run: the form and images come back from session storage, the
// running request is found via /api/generations/latest and polled again, and
// no POST is sent after the reload.
import { T, fillBrief, launch, openApp, pickGallery, posts, shot, uploadProduct, waitActive, waitApiIdle, waitOnline, waitSettled, waitUploaded } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const browser = await launch()
const report = {}
try {
  await waitApiIdle()
  const { page, log } = await openApp(browser, { width: 1440, locale })
  await uploadProduct(page)
  await waitUploaded(page, 1)
  await pickGallery(page, locale, 4)
  await fillBrief(page, { instructions: "Slow editorial scene [fixture:slow]" })
  await page.getByRole("button", { name: T[locale].generate, exact: true }).click()
  await waitActive(page)
  await page.waitForTimeout(2500)
  report.postsBeforeReload = posts(log).length
  const mark = log.requests.length

  await page.reload()
  await waitOnline(page)
  await waitActive(page)
  report.afterReloadShot = await shot(page, `t4-reload-1440-${locale}-01-after-reload.png`, false)
  report.restored = await page.evaluate(() => ({
    productName: document.querySelector("#brief-productName")?.value,
    exactText: document.querySelector("#brief-exactText")?.value,
    productPreview: document.querySelector('[data-upload-state="uploaded"] img')?.getAttribute("src"),
    galleryPick: !!document.querySelector("#inspiration-gallery-change"),
    elapsedText: document.querySelector('[role="timer"]')?.textContent,
  }))
  await waitSettled(page, 40000)
  report.completedShot = await shot(page, `t4-reload-1440-${locale}-02-completed.png`, false)
  const afterReload = log.requests.slice(mark)
  report.requestsAfterReload = {
    posts: afterReload.filter((r) => r.method === "POST").length,
    gets: [...new Set(afterReload.filter((r) => r.method === "GET").map((r) => r.path.replace(/[0-9a-f-]{36}/, ":id")))],
    pollCount: afterReload.filter((r) => /^\/api\/generations\/[0-9a-f-]{36}$/.test(r.path)).length,
  }
  report.totalGenerationPosts = posts(log).length
  report.sessionKeys = await page.evaluate(() => Object.keys(sessionStorage))
  report.sessionSnapshot = await page.evaluate(() => sessionStorage.getItem("genimage.v2.form"))
  report.consoleErrors = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
