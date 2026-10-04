// MOCKED /api/config mode "api": checks the real-mode wording (sidebar mode,
// paid notice, Generate another hint) without any generation request.
import { APP, launch, setLocale, shot, waitOnline } from "./lib.mjs"

const browser = await launch()
const report = {}
try {
  for (const locale of ["uz", "ru"]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    const posts = []
    page.on("request", (r) => { if (r.method() === "POST") posts.push(r.url()) })
    await page.route("**/api/config", async (route) => {
      const real = await route.fetch()
      await route.fulfill({ response: real, json: { ...(await real.json()), mode: "api" } })
    })
    await page.goto(APP)
    await waitOnline(page)
    if (locale === "ru") await setLocale(page, "ru")
    report[locale] = await page.evaluate(() => ({
      sidebar: document.querySelector('[data-slot="sidebar-footer"]')?.innerText.split("\n").slice(0, 3).join(" | "),
      generateNotice: document.querySelector("#generate-notice")?.innerText,
      againHint: document.querySelector("#generate-again-hint")?.innerText ?? null,
      fixtureBadgeInHeader: !!document.querySelector('section[aria-labelledby="result-heading"] > div [data-slot="badge"]'),
    }))
    report[locale].posts = posts.length
    report[locale].shot = await shot(page, `t4-mock-1440-${locale}-07-api-mode-labels-MOCKED.png`, false)
    await context.close()
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
