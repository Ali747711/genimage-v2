// T4 review fixes, browser checks (fixture API; network failure injected
// with Playwright routing: the POST reaches the real server, the browser
// never sees the answer).
// A) Generate off + hint while unconfirmed; Resend → 200 replay.
// B) Discard → GET-only refresh (0 POSTs) → Generate on.
// C) Reload when latest = the same request, now terminal → no stale notice.
// D) 390 ru attribution: billing failure after a success.
import { APP, T, fillBrief, launch, openApp, pickGallery, posts, setLocale, shot, uploadProduct, waitApiIdle, waitOnline, waitSettled, waitUploaded } from "./lib.mjs"

const browser = await launch()
const report = {}
const t = T.uz
const notices = (page) => page.evaluate(() => [...document.querySelectorAll('section[aria-labelledby="result-heading"] [role="alert"]')].map((n) => n.innerText.replace(/\n+/g, " | ")))
const latestId = () => fetch(APP + "api/generations/latest").then((r) => r.json()).then((d) => d.latest?.id ?? null)
const pendingStored = (page) => page.evaluate(() => sessionStorage.getItem("genimage.v2.pendingSubmission") !== null)

async function prepared(locale = "uz", width = 1440) {
  const session = await openApp(browser, { width, locale })
  await uploadProduct(session.page)
  await waitUploaded(session.page, 1)
  await pickGallery(session.page, locale, 2)
  await fillBrief(session.page)
  return session
}

/** Click Generate; the server gets the POST, the browser sees a reset. */
async function loseResponse(page) {
  await page.route("**/api/generations", async (route) => {
    if (route.request().method() !== "POST") return route.continue()
    await route.fetch()
    await route.abort("connectionreset")
  })
  await page.getByRole("button", { name: t.generate, exact: true }).click()
  await page.getByRole("button", { name: t.resend }).waitFor({ timeout: 5000 })
  await page.unroute("**/api/generations")
}

async function generateState(page) {
  return page.evaluate((label) => {
    const buttons = [...document.querySelectorAll("button")].filter((b) => b.textContent.trim() === label || ["Yana yaratish", "Qayta urinish"].includes(b.textContent.trim()))
    return {
      buttons: buttons.map((b) => ({ label: b.textContent.trim(), disabled: b.disabled || b.getAttribute("aria-disabled") === "true" })),
      hint: document.querySelector("#generate-notice")?.innerText.split("\n").at(-1) ?? null,
    }
  }, t.generate)
}

try {
  // A) Blocked while unconfirmed, Resend replays.
  await waitApiIdle()
  {
    const { page, log } = await prepared()
    const before = await latestId()
    await loseResponse(page)
    const created = await latestId()
    report.A = { serverCreated: created !== before, whileUnconfirmed: await generateState(page), notices: await notices(page) }
    report.A.shot = await shot(page, "t4-fix-1440-uz-01-unconfirmed-generate-blocked.png", false)
    await waitApiIdle()
    const responsesBefore = log.responses.length
    await page.getByRole("button", { name: t.resend }).click()
    await waitSettled(page)
    const sent = posts(log)
    report.A.resend = {
      generationPosts: sent.length,
      sameKey: sent[0].key === sent[1].key,
      status: log.responses.slice(responsesBefore).filter((r) => r.path === "/api/generations").map((r) => r.status),
      sameServerRequest: (await latestId()) === created,
      afterResend: await generateState(page),
    }
    await page.context().close()
  }

  // B) Discard: GET-only refresh, then Generate is on.
  await waitApiIdle()
  {
    const { page, log } = await prepared()
    await loseResponse(page)
    const created = await latestId()
    await waitApiIdle()
    const mark = log.requests.length
    await page.getByRole("button", { name: /Bekor qilish/ }).click()
    await page.waitForFunction((label) => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === label && !b.disabled && b.getAttribute("aria-disabled") !== "true"), t.generate, { timeout: 8000 })
    const after = log.requests.slice(mark)
    report.B = {
      requestsAfterDiscard: after.map((r) => `${r.method} ${r.path.replace(/[0-9a-f-]{36}/, ":id")}`),
      posts: after.filter((r) => r.method === "POST").length,
      pendingStored: await pendingStored(page),
      notices: await notices(page),
      shownRequestIsTheLostOne: await page.evaluate(() => !!document.querySelector('section[aria-labelledby="result-heading"] a[download]')?.getAttribute("href")),
      latestDownload: await page.locator('section[aria-labelledby="result-heading"] a[download]').first().getAttribute("href"),
      expectedDownload: `/api/generations/${created}/download`,
      generate: await generateState(page),
      shot: await shot(page, "t4-fix-1440-uz-02-after-discard-refresh.png", false),
    }
    await page.context().close()
  }

  // C) Reload when the lost request already finished (terminal, same body).
  await waitApiIdle()
  {
    const { page, log } = await prepared()
    await loseResponse(page)
    const status = await waitApiIdle()
    const mark = log.requests.length
    await page.reload()
    await waitOnline(page)
    await page.waitForTimeout(500)
    report.C = {
      serverStatusBeforeReload: status,
      postsAfterReload: log.requests.slice(mark).filter((r) => r.method === "POST").length,
      notices: await notices(page),
      pendingStored: await pendingStored(page),
      generate: await generateState(page),
      shot: await shot(page, "t4-fix-1440-uz-03-reload-terminal-match-no-notice.png", false),
    }
    await page.context().close()
  }

  // D) Attribution at 390 ru: billing failure after a success.
  await waitApiIdle()
  {
    const { page } = await prepared("ru", 390)
    await page.getByRole("button", { name: T.ru.generate, exact: true }).click()
    await waitSettled(page)
    await page.locator("#brief-creativeInstructions").fill("Pink scene [fixture:billing]")
    await page.getByRole("button", { name: T.ru.another }).first().click()
    await page.waitForTimeout(500)
    await waitSettled(page)
    report.D = await page.evaluate(() => {
      const section = document.querySelector('section[aria-labelledby="result-heading"]')
      const order = [...section.querySelectorAll('[role="alert"], [role="note"], [data-slot="collapsible"], section[aria-labelledby="previous-result-heading"]')]
        .map((n) => n.getAttribute("role") ?? (n.matches("section") ? "previous-result" : "prompt"))
      return { order }
    })
    await page.locator('[role="note"]').scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy(0, -260))
    report.D.shot = await shot(page, "t4-fix-390-ru-04-billing-details-above-previous.png", false)
    report.D.fullShot = await shot(page, "t4-fix-390-ru-04-billing-details-above-previous-full.png", true)
    await page.context().close()
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
