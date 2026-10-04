// Not-configured (MOCKED responses), unconfirmed submissions and retries
// (network failures injected with Playwright routing; the server is real),
// and real/mocked 400 rejections.
// Usage: node mocked.mjs <uz|ru> [width]
import { APP, T, fillBrief, launch, openApp, pickGallery, posts, setLocale, shot, uploadProduct, waitActive, waitApiIdle, waitOnline, waitSettled, waitUploaded } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `t4-mock-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
const notices = (page) => page.evaluate(() => [...document.querySelectorAll('section[aria-labelledby="result-heading"] [role="alert"], section[aria-labelledby="result-heading"] [role="status"]')].map((n) => n.innerText.replace(/\n+/g, " | ")).filter(Boolean))
const generateEnabled = (page) => page.getByRole("button", { name: t.generate, exact: true }).isEnabled()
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
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    await page.route("**/api/config", async (route) => {
      const real = await route.fetch()
      await route.fulfill({ response: real, json: { ...(await real.json()), readiness: "not_configured" } })
    })
    await page.goto(APP)
    await waitOnline(page)
    if (locale === "ru") await setLocale(page, "ru")
    report.notConfiguredMocked = {
      notices: await notices(page),
      sidebar: await page.evaluate(() => document.querySelector('[data-slot="sidebar-footer"]')?.innerText.split("\n").slice(0, 3).join(" | ")),
      generateEnabled: await generateEnabled(page),
      shot: await shot(page, `${tag}-01-not-configured-MOCKED.png`, false),
    }
    await context.close()
  }

  // 2) MOCKED: POST answered 503 not_configured.
  {
    const { page, log } = await prepared()
    await page.route("**/api/generations", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 503, json: { error: { code: "not_configured", message: "mock" } } })
        : route.continue()
    )
    await page.getByRole("button", { name: t.generate, exact: true }).click()
    await page.waitForTimeout(800)
    report.post503Mocked = { posts: posts(log).length, notices: await notices(page), generateEnabled: await generateEnabled(page), shot: await shot(page, `${tag}-02-post-503-MOCKED.png`, false) }
    await page.context().close()
  }

  // 3) Response lost: the server CREATES the request, the browser sees a
  //    network error. Retry resends the same key + body → 200 replay, same id.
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
    await page.getByRole("button", { name: t.generate, exact: true }).click()
    await page.getByRole("button", { name: t.resend }).waitFor({ timeout: 5000 })
    await page.unroute("**/api/generations")
    const createdId = await latestId()
    const pending = await page.evaluate(() => JSON.parse(sessionStorage.getItem("genimage.v2.pendingSubmission") ?? "null"))
    report.responseLost = {
      serverStatusForLostResponse: createdStatus,
      serverCreatedNewRequest: createdId !== latestBefore,
      notices: await notices(page),
      pendingStored: pending && { keyMatchesSent: pending.key === posts(log)[0].key, hasBytes: JSON.stringify(pending).includes("data:") },
      shot: await shot(page, `${tag}-03-unconfirmed-response-lost.png`, false),
    }
    // Wait for the server-side run to finish so the replay is not "busy".
    await waitApiIdle()
    const responsesBefore = log.responses.length
    await page.getByRole("button", { name: t.resend }).click()
    await waitActive(page).catch(() => {})
    await waitSettled(page)
    const sent = posts(log)
    report.responseLost.retry = {
      posts: sent.length,
      sameKey: sent[0].key === sent[1].key,
      sameBody: sent[0].body === sent[1].body,
      retryStatus: log.responses.slice(responsesBefore).filter((r) => r.path === "/api/generations").map((r) => r.status),
      noNewServerRequest: (await latestId()) === createdId,
      pendingCleared: await page.evaluate(() => sessionStorage.getItem("genimage.v2.pendingSubmission") === null),
      notices: await notices(page),
    }
    await page.context().close()
  }

  // 4) Never sent (aborted before the server): notice survives a reload,
  //    the reload sends nothing, and the retry creates it once (202).
  {
    const { page, log } = await prepared()
    await page.route("**/api/generations", (route) => (route.request().method() === "POST" ? route.abort("failed") : route.continue()))
    await page.getByRole("button", { name: t.generate, exact: true }).click()
    await page.getByRole("button", { name: t.resend }).waitFor({ timeout: 5000 })
    await page.unroute("**/api/generations")
    const firstKey = posts(log)[0].key
    const mark = log.requests.length
    await page.reload()
    await waitOnline(page)
    // The UI language is in memory only (T1b limitation): re-apply it.
    if (locale === "ru") await setLocale(page, "ru")
    await page.getByRole("button", { name: t.resend }).waitFor({ timeout: 5000 })
    report.neverSent = {
      afterReload: { posts: log.requests.slice(mark).filter((r) => r.method === "POST").length, notices: await notices(page), formKept: await page.locator("#brief-productName").inputValue() },
      shot: await shot(page, `${tag}-04-unconfirmed-after-reload.png`, false),
    }
    await page.getByRole("button", { name: t.resend }).click()
    await waitSettled(page)
    const sent = posts(log)
    report.neverSent.retry = { totalPosts: sent.length, sameKey: sent[1]?.key === firstKey, status: log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status) }
    // A new Generate afterwards uses a new key.
    await page.getByRole("button", { name: t.generate, exact: true }).click()
    await waitSettled(page)
    report.neverSent.newGenerateUsesNewKey = posts(log).at(-1).key !== firstKey
    await page.context().close()
  }

  // 5) REAL 400 unknown_asset: a stale product reference in session storage.
  {
    const { page, log } = await prepared()
    await page.evaluate(() => {
      const snapshot = JSON.parse(sessionStorage.getItem("genimage.v2.form"))
      const missing = "00000000-0000-4000-8000-000000000000"
      snapshot.product = { ...snapshot.product, id: missing, url: `/api/assets/${missing}` }
      sessionStorage.setItem("genimage.v2.form", JSON.stringify(snapshot))
    })
    await page.reload()
    await waitOnline(page)
    // The UI language is in memory only (T1b limitation): re-apply it.
    if (locale === "ru") await setLocale(page, "ru")
    await page.getByRole("button", { name: t.generate, exact: true }).click()
    await page.waitForTimeout(800)
    report.unknownAssetReal = { status: log.responses.filter((r) => r.path === "/api/generations").map((r) => r.status), notices: await notices(page), generateEnabled: await generateEnabled(page), shot: await shot(page, `${tag}-05-rejected-unknown-asset.png`, false) }
    await page.context().close()
  }

  // 6) MOCKED 400 with field paths → localized field labels.
  {
    const { page } = await prepared()
    await page.route("**/api/generations", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { error: { code: "invalid_request", message: "mock", fields: [{ field: "seller.productName", message: "x" }, { field: "seller.productDetails", message: "y" }] } } })
        : route.continue()
    )
    await page.getByRole("button", { name: t.generate, exact: true }).click()
    await page.waitForTimeout(800)
    report.fields400Mocked = { notices: await notices(page), shot: await shot(page, `${tag}-06-rejected-fields-MOCKED.png`, false) }
    await page.context().close()
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
