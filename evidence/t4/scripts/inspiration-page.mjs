// Inspiration page: "Upload your own" uses the same inspiration slot (real
// upload), and the choice carries over to Create post. No generation POST.
import { INPUTS, launch, openApp, overflow, posts, shot } from "./lib.mjs"

const width = Number(process.argv[2] ?? 768)
const locale = process.argv[3] ?? "uz"
const browser = await launch()
const report = {}
try {
  const { page, log } = await openApp(browser, { width, locale })
  await page.goto("http://127.0.0.1:5173/#/inspiration")
  await page.locator("input[type=file]").first().setInputFiles(INPUTS + "inspiration.jpg")
  await page.waitForSelector('[data-upload-state="uploaded"]', { timeout: 8000 })
  report.pageShot = await shot(page, `t4-insp-${width}-${locale}-01-uploaded-on-inspiration-page.png`, false)
  report.assetPosts = posts(log, "/api/assets").length
  await page.goto("http://127.0.0.1:5173/#/create")
  await page.waitForTimeout(500)
  report.carriedToCreate = await page.evaluate(() => document.querySelectorAll('[data-upload-state="uploaded"]').length)
  report.generationPosts = posts(log).length
  report.overflowPx = await overflow(page)
  report.consoleErrors = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report))
