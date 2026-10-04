// After a success: refused / billing / timeout failures keep the previous
// poster in the canvas with its download; busy (409) while another client
// runs; then an API restart mid-run → interrupted (real outage via tmux).
// Usage: node states.mjs <1440|768|390> <uz|ru>
import { T, allPosts, apiStartSlowRun, fillBrief, launch, openApp, overflow, pickGallery, posts, sendButton, shot, startApi, stopApi, uploadProduct, waitActive, waitApiIdle, waitSettled, waitUploaded } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const locale = process.argv[3] ?? "uz"
const tag = `states-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag, scenarios: {} }

async function resultState(page) {
  return page.evaluate(() => {
    const alerts = [...document.querySelectorAll('[role="alert"]')].map((n) => n.innerText.replace(/\n+/g, " | ")).filter(Boolean)
    const canvas = document.querySelector('section[aria-labelledby="result-heading"]')
    const previous = canvas?.querySelector('section[aria-labelledby="previous-result-heading"]')
    const img = previous?.querySelector("img")
    const toolbar = [...document.querySelectorAll("header a, header button")].map((n) => n.textContent.trim()).filter(Boolean)
    return {
      alerts,
      previousInCanvas: !!previous,
      previousLabel: previous?.querySelector("h3")?.innerText ?? null,
      previousImageLoaded: (img?.naturalWidth ?? 0) > 0,
      previousShown: img ? `${img.clientWidth}x${img.clientHeight}` : null,
      objectFit: img ? getComputedStyle(img).objectFit : null,
      toolbar,
      downloadHref: document.querySelector("header a[download]")?.getAttribute("href") ?? null,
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
  await sendButton(page, locale).click()
  await waitSettled(page)
  report.successPosts = posts(log).length
  const successDownload = await page.locator("header a[download]").getAttribute("href")

  for (const marker of ["refused", "billing", "timeout"]) {
    const before = posts(log).length
    await page.locator("#brief-creativeInstructions").fill(`Pink scene [fixture:${marker}]`)
    // Generate another / Try again in the header toolbar: a new request.
    await page.getByRole("button", { name: before === 1 ? t.another : t.tryAgain }).first().click()
    await page.waitForTimeout(500)
    await waitSettled(page, 20000)
    await page.locator("#result-heading").scrollIntoViewIfNeeded()
    const state = await resultState(page)
    report.scenarios[marker] = {
      postsForClick: posts(log).length - before,
      ...state,
      downloadIsPreviousSuccess: state.downloadHref === successDownload,
      shot: await shot(page, `${tag}-${marker}.png`, false),
      fullShot: await shot(page, `${tag}-${marker}-full.png`, true),
    }
  }

  // Busy: another client starts a slow run; this tab's Try again gets 409.
  const other = await apiStartSlowRun()
  const before = posts(log).length
  await page.locator("#brief-creativeInstructions").fill("Pink floral editorial scene")
  await page.getByRole("button", { name: t.tryAgain }).first().click()
  await page.waitForFunction(() => [...document.querySelectorAll('[role="alert"]')].some((n) => /Boshqa generatsiya|другая генерация/i.test(n.textContent)), null, { timeout: 5000 })
  await page.waitForTimeout(300)
  report.scenarios.busy = {
    otherClient: other.status,
    postsForClick: posts(log).length - before,
    statuses: log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status),
    ...(await resultState(page)),
    sendEnabled: await sendButton(page, locale).isEnabled(),
    shot: await shot(page, `${tag}-busy.png`, false),
  }
  await waitApiIdle()

  // Interrupted: a quick API restart mid-run; polling recovers by itself and
  // the server reports the run as interrupted. The previous success stays.
  await page.locator("#brief-creativeInstructions").fill("Slow scene [fixture:slow]")
  await page.getByRole("button", { name: t.tryAgain }).first().click()
  await waitActive(page)
  const postsBeforeStop = allPosts(log).length
  stopApi()
  await page.waitForTimeout(2500)
  await startApi()
  await waitSettled(page, 30000)
  await page.waitForTimeout(400)
  report.scenarios.interrupted = {
    postsAfterStop: allPosts(log).length - postsBeforeStop,
    ...(await resultState(page)),
    shot: await shot(page, `${tag}-interrupted.png`, false),
  }
  report.overflowPx = await overflow(page)
  report.consoleErrors = log.console
  await waitApiIdle()
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
