// Paid-call guards: Enter in the composer and in a field sends 0 POSTs; a
// double click sends exactly 1 POST; a reload mid-run sends 0 POSTs and
// polling resumes; send is disabled while a run is active. The partial
// report is printed even when a step fails.
// Usage: node guards.mjs <uz|ru> [width]
import { T, allPosts, fillBrief, launch, openApp, pickGallery, posts, sendButton, sendState, shot, uploadProduct, waitActive, waitApiIdle, waitOnline, waitSettled, waitUploaded } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `guards-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
try {
  await waitApiIdle()
  const { page, log } = await openApp(browser, { width, locale })
  await uploadProduct(page)
  await waitUploaded(page, 1)
  await pickGallery(page, locale, 1)
  // The fixture tag must stay at the end of the text, so the Enter test
  // types before it.
  await fillBrief(page, { instructions: "Slow run for the guards [fixture:slow]" })

  // 1) Enter in the composer textarea and in a text field: no POST.
  const textarea = page.locator("#brief-creativeInstructions")
  await textarea.focus()
  await page.keyboard.press("Home")
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.type("first line")
  await page.locator("#brief-productName").focus()
  await page.keyboard.press("Enter")
  await page.waitForTimeout(600)
  report.enter = { posts: posts(log).length, textareaValue: await textarea.inputValue(), forms: await page.locator("form").count() }

  // 2) Double click on send: exactly one POST, then the button is disabled.
  const sentAt = Date.now()
  await sendButton(page, locale).dblclick()
  await waitActive(page)
  await page.waitForTimeout(800)
  report.doubleClick = { posts: posts(log).length, statuses: log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status), sendWhileActive: await sendState(page), msSinceSend: Date.now() - sentAt }
  report.activeShot = await shot(page, `${tag}-01-active.png`, false)

  // 3) Reload mid-run: 0 POSTs, timer continues from the server time, run completes.
  const beforeReload = allPosts(log).length
  await page.reload()
  await waitOnline(page)
  await waitActive(page, 5000)
  const timer = await page.locator('[role="timer"]').innerText()
  report.afterReload = { msSinceSend: Date.now() - sentAt, posts: allPosts(log).length - beforeReload, timer, sendWhileActive: await sendState(page), briefRestored: await page.locator("#brief-productName").inputValue(), instructionsRestored: await textarea.inputValue(), shot: await shot(page, `${tag}-02-after-reload.png`, false) }
  await waitSettled(page, 90000)
  await page.waitForFunction((done) => [...document.querySelectorAll('[role="status"]')].some((n) => n.textContent === done), t.done, { timeout: 5000 })
  report.completed = { postsSinceReload: allPosts(log).length - beforeReload, shot: await shot(page, `${tag}-03-completed.png`, false) }
  report.consoleErrors = log.console
} catch (error) {
  report.error = String(error).split("\n")[0]
} finally {
  await browser.close()
  console.log(JSON.stringify(report, null, 2))
}
