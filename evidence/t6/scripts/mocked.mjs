// MOCKED and injected states (the server is real; responses are altered with
// Playwright routing and labeled as such in the screenshot names):
// not configured, 503 on POST, unconfirmed (response lost) → Resend replay,
// unconfirmed → Discard (0 POSTs), rejected 400 with fields, unreachable at
// load → Reconnect, lost mid-run → Reconnect.
// Usage: node mocked.mjs <uz|ru> [width]
import { APP, T, allPosts, fillBrief, launch, openApp, pickGallery, posts, sendButton, setLocale, shot, startApi, stopApi, uploadProduct, waitActive, waitApiIdle, waitOnline, waitSettled, waitUploaded } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `mocked-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
const notices = (page) => page.evaluate(() => [...document.querySelectorAll('[role="alert"], [role="status"]')].map((n) => n.innerText.replace(/\n+/g, " | ")).filter(Boolean))
const statusPill = (page) => page.evaluate(() => document.querySelector("header p[title]")?.innerText.replace(/\n+/g, " ") ?? null)
const sendEnabled = (page) => sendButton(page, locale).isEnabled()
const latestId = () => fetch(APP + "api/generations/latest").then((r) => r.json()).then((d) => d.latest?.id ?? null)

async function prepared(options = {}) {
  const session = await openApp(browser, { width, locale, ...options })
  await uploadProduct(session.page)
  await waitUploaded(session.page, 1)
  await pickGallery(session.page, locale, 5)
  await fillBrief(session.page)
  return session
}

try {
  await waitApiIdle()

  // 1) MOCKED: /api/config says not_configured.
  {
    const { page, log } = await openApp(browser, {
      width, locale,
      route: (p) => p.route("**/api/config", async (route) => {
        const real = await route.fetch()
        await route.fulfill({ response: real, json: { ...(await real.json()), readiness: "not_configured" } })
      }),
    })
    report.notConfiguredMocked = { notices: await notices(page), statusPill: await statusPill(page), sendEnabled: await sendEnabled(page), posts: allPosts(log).length, shot: await shot(page, `${tag}-01-not-configured-MOCKED.png`, false) }
    await page.context().close()
  }

  // 2) MOCKED: POST answered 503 not_configured.
  {
    const { page, log } = await prepared()
    await page.route("**/api/generations", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 503, json: { error: { code: "not_configured", message: "mock" } } })
        : route.continue()
    )
    await sendButton(page, locale).click()
    await page.waitForTimeout(800)
    report.post503Mocked = { posts: posts(log).length, notices: await notices(page), statusPill: await statusPill(page), sendEnabled: await sendEnabled(page), shot: await shot(page, `${tag}-02-post-503-MOCKED.png`, false) }
    await page.context().close()
  }

  // 3) Response lost: the server CREATES the request, the browser sees a
  //    network error → unconfirmed (Resend / Discard), send disabled.
  //    Resend reuses the same key + body → replay, no new server request.
  {
    const { page, log } = await prepared()
    const latestBefore = await latestId()
    let createdStatus = null
    await page.route("**/api/generations", async (route) => {
      if (route.request().method() !== "POST") return route.continue()
      const response = await route.fetch()
      createdStatus = response.status()
      await route.abort("connectionreset")
    })
    await sendButton(page, locale).click()
    await page.getByRole("button", { name: t.resend }).waitFor({ timeout: 5000 })
    await page.unroute("**/api/generations")
    const createdId = await latestId()
    report.responseLost = {
      serverStatusForLostResponse: createdStatus,
      serverCreatedNewRequest: createdId !== latestBefore,
      notices: await notices(page),
      sendEnabled: await sendEnabled(page),
      discardPresent: await page.getByRole("button", { name: t.discard }).count(),
      shot: await shot(page, `${tag}-03-unconfirmed.png`, false),
    }
    await waitApiIdle()
    const responsesBefore = log.responses.length
    await page.getByRole("button", { name: t.resend }).click()
    await waitActive(page).catch(() => {})
    await waitSettled(page)
    const sent = posts(log)
    report.responseLost.resend = { posts: sent.length, sameKey: sent[0].key === sent[1].key, sameBody: sent[0].body === sent[1].body, status: log.responses.slice(responsesBefore).filter((r) => r.path === "/api/generations").map((r) => r.status), noNewServerRequest: (await latestId()) === createdId, sendEnabledAfter: await sendEnabled(page) }
    await page.context().close()
  }

  // 4) Never sent (aborted before the server) → Discard: 0 POSTs, only GETs,
  //    send enabled again afterwards.
  {
    const { page, log } = await prepared()
    await page.route("**/api/generations", (route) => (route.request().method() === "POST" ? route.abort("failed") : route.continue()))
    await sendButton(page, locale).click()
    await page.getByRole("button", { name: t.discard }).waitFor({ timeout: 5000 })
    await page.unroute("**/api/generations")
    const mark = log.requests.length
    await page.getByRole("button", { name: t.discard }).click()
    await page.waitForFunction((label) => [...document.querySelectorAll("button")].some((b) => b.getAttribute("aria-label") === label && b.getAttribute("aria-disabled") !== "true" && !b.disabled), t.generate, { timeout: 8000 })
    report.discard = { requestsAfterDiscard: log.requests.slice(mark).map((r) => `${r.method} ${r.path}`), posts: allPosts(log).length, notices: await notices(page), sendEnabled: await sendEnabled(page), shot: await shot(page, `${tag}-04-after-discard.png`, false) }
    await page.context().close()
  }

  // 5) MOCKED 400 with field paths → localized field labels.
  {
    const { page, log } = await prepared()
    await page.route("**/api/generations", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { error: { code: "invalid_request", message: "mock", fields: [{ field: "seller.productName", message: "x" }, { field: "seller.productDetails", message: "y" }] } } })
        : route.continue()
    )
    await sendButton(page, locale).click()
    await page.waitForTimeout(800)
    report.fields400Mocked = { posts: posts(log).length, notices: await notices(page), sendEnabled: await sendEnabled(page), shot: await shot(page, `${tag}-05-rejected-fields-MOCKED.png`, false) }
    await page.context().close()
  }

  // 6) Unreachable at load (API stopped) → Reconnect (GET only) → online.
  {
    stopApi()
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } })
    const page = await context.newPage()
    const log = { requests: [] }
    page.on("request", (r) => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/")) log.requests.push(`${r.method()} ${u.pathname}`) })
    await page.goto(APP)
    await page.evaluate(() => sessionStorage.clear())
    await page.goto(APP)
    await page.getByRole("button", { name: t.reconnect }).waitFor({ timeout: 10000 })
    if (locale === "ru") await setLocale(page, "ru")
    report.unreachable = { notices: await notices(page), statusPill: await statusPill(page), sendEnabled: await sendEnabled(page), shot: await shot(page, `${tag}-06-unreachable.png`, false) }
    await startApi()
    await page.getByRole("button", { name: t.reconnect }).click()
    await page.waitForFunction((label) => [...document.querySelectorAll("button")].some((b) => b.getAttribute("aria-label") === label && b.getAttribute("aria-disabled") !== "true" && !b.disabled), t.generate, { timeout: 8000 })
    report.unreachable.afterReconnect = { statusPill: await statusPill(page), sendEnabled: await sendEnabled(page), posts: log.requests.filter((r) => r.startsWith("POST")).length, shot: await shot(page, `${tag}-07-reconnected.png`, false) }
    await context.close()
  }

  // 7) Lost mid-run: status reads fail past the poll limit → Reconnect.
  {
    const { page, log } = await prepared()
    await page.locator("#brief-creativeInstructions").fill("Slow scene [fixture:slow]")
    await sendButton(page, locale).click()
    await waitActive(page)
    await page.route(/\/api\/generations\/[0-9a-f-]+$/, (route) => route.abort("failed"))
    await page.getByRole("button", { name: t.reconnect }).waitFor({ timeout: 25000 })
    report.lost = { notices: await notices(page), statusPill: await statusPill(page), shot: await shot(page, `${tag}-08-lost.png`, false) }
    await page.unroute(/\/api\/generations\/[0-9a-f-]+$/)
    const postsBefore = allPosts(log).length
    await page.getByRole("button", { name: t.reconnect }).click()
    await waitSettled(page, 60000)
    report.lost.afterReconnect = { notices: await notices(page), posts: allPosts(log).length - postsBefore, shot: await shot(page, `${tag}-09-lost-recovered.png`, false) }
    await page.context().close()
  }
  await waitApiIdle()
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
