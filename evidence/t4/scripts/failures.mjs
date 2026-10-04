// After a success: refused / billing / timeout failures keep the previous
// image and its download; then busy (409) when another client is running.
// Usage: node failures.mjs <1440|768|390> <uz|ru>
import { T, apiStartSlowRun, fillBrief, launch, openApp, overflow, pickGallery, posts, shot, uploadProduct, waitApiIdle, waitSettled, waitUploaded } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = `t4-fail-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag, scenarios: {} }

async function resultState(page) {
  return page.evaluate(() => {
    const section = document.querySelector('section[aria-labelledby="result-heading"]')
    const alert = section.querySelector('[role="alert"]')
    const previous = section.querySelector('section[aria-labelledby="previous-result-heading"]')
    return {
      alert: alert?.innerText.replace(/\n+/g, " | ") ?? null,
      previousShown: !!previous,
      previousDownload: previous?.querySelector("a[download]")?.getAttribute("href") ?? null,
      previousImageLoaded: (previous?.querySelector("img")?.naturalWidth ?? 0) > 0,
    }
  })
}

try {
  await waitApiIdle()
  const { page, log } = await openApp(browser, { width, locale })
  await uploadProduct(page)
  await waitUploaded(page, 1)
  await pickGallery(page, locale, 1)
  await fillBrief(page)
  await page.getByRole("button", { name: t.generate, exact: true }).click()
  await waitSettled(page)
  report.successPosts = posts(log).length

  for (const marker of ["refused", "billing", "timeout"]) {
    const before = posts(log).length
    await page.locator("#brief-creativeInstructions").fill(`Pink scene [fixture:${marker}]`)
    // Generate another / Try again: a new request with the current inputs.
    await page.getByRole("button", { name: before === 1 ? t.another : t.tryAgain }).first().click()
    await page.waitForTimeout(500)
    await waitSettled(page, 20000)
    await page.locator("#result-heading").scrollIntoViewIfNeeded()
    report.scenarios[marker] = {
      postsForClick: posts(log).length - before,
      ...(await resultState(page)),
      shot: await shot(page, `${tag}-${marker}.png`, false),
    }
  }

  // Busy: another client starts a slow run; this tab's Generate gets 409.
  const other = await apiStartSlowRun()
  const before = posts(log).length
  await page.locator("#brief-creativeInstructions").fill("Pink floral editorial scene")
  await page.getByRole("button", { name: t.tryAgain }).first().click()
  await page.waitForFunction(() => [...document.querySelectorAll('[role="alert"]')].length > 0, null, { timeout: 5000 })
  await page.waitForTimeout(300)
  report.scenarios.busy = {
    otherClient: other.status,
    postsForClick: posts(log).length - before,
    statuses: log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status),
    alerts: await page.evaluate(() => [...document.querySelectorAll('section[aria-labelledby="result-heading"] [role="alert"]')].map((n) => n.innerText.replace(/\n+/g, " | "))),
    generateEnabled: await page.getByRole("button", { name: t.generate, exact: true }).isEnabled(),
    shot: await shot(page, `${tag}-busy.png`, false),
  }
  report.overflowPx = await overflow(page)
  report.consoleErrors = log.console
  await waitApiIdle()
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
