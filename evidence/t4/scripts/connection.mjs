// Real outages of the fixture API (tmux session stopped/restarted):
// 1) backend down at load → unreachable, Generate off → reconnect (GET only)
// 2) API stopped mid-run past the poll limit → lost → restart → manual
//    reconnect shows "interrupted" (server marked it at startup, no replay)
// 3) quick restart mid-run → polling recovers by itself → "interrupted"
// Usage: node connection.mjs <uz|ru> [width]
import { T, fillBrief, launch, openApp, pickGallery, posts, shot, startApi, stopApi, uploadProduct, waitActive, waitApiIdle, waitSettled, waitUploaded, APP } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `t4-conn-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
const alerts = (page) => page.evaluate(() => [...document.querySelectorAll('section[aria-labelledby="result-heading"] [role="alert"], section[aria-labelledby="result-heading"] [role="status"]')].map((n) => n.innerText.replace(/\n+/g, " | ")).filter(Boolean))
const sidebar = (page) => page.evaluate(() => document.querySelector('[data-slot="sidebar-footer"]')?.innerText.split("\n").slice(0, 3).join(" | ") ?? null)

async function startSlowRun(page) {
  await page.locator("#brief-creativeInstructions").fill("Slow scene [fixture:slow]")
  await page.getByRole("button", { name: t.generate, exact: true }).click()
  await waitActive(page)
}

try {
  // 1) Backend down at load.
  await waitApiIdle()
  stopApi()
  const down = await openApp(browser, { width, locale })
  const { page, log } = down
  await page.getByRole("button", { name: t.reconnect }).waitFor({ timeout: 8000 })
  report.down = {
    alerts: await alerts(page),
    sidebar: await sidebar(page),
    generateEnabled: await page.getByRole("button", { name: t.generate, exact: true }).isEnabled(),
    shot: await shot(page, `${tag}-01-backend-down.png`, false),
  }
  // Reconnect while still down: stays unreachable, only GETs.
  await page.getByRole("button", { name: t.reconnect }).click()
  await page.waitForTimeout(1500)
  report.down.stillDownAlerts = await alerts(page)
  await startApi()
  await page.getByRole("button", { name: t.reconnect }).click()
  // Online again once Generate is enabled (the notice and its button go away).
  await page.waitForFunction((label) => [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === label && !b.disabled && b.getAttribute("aria-disabled") !== "true"), t.generate, { timeout: 8000 })
  report.down.afterReconnect = { sidebar: await sidebar(page), generateEnabled: await page.getByRole("button", { name: t.generate, exact: true }).isEnabled() }
  report.down.postsWhileDown = log.requests.filter((r) => r.method === "POST").length
  report.down.recoveredShot = await shot(page, `${tag}-02-reconnected.png`, false)

  // 2) Stop mid-run past the poll limit → lost → manual reconnect → interrupted.
  await uploadProduct(page)
  await waitUploaded(page, 1)
  await pickGallery(page, locale, 3)
  await fillBrief(page)
  await startSlowRun(page)
  const postsBefore = posts(log).length
  stopApi()
  await page.getByRole("button", { name: t.reconnect }).waitFor({ timeout: 20000 })
  report.lost = { alerts: await alerts(page), sidebar: await sidebar(page), shot: await shot(page, `${tag}-03-connection-lost.png`, false) }
  await startApi()
  await page.getByRole("button", { name: t.reconnect }).click()
  await waitSettled(page, 10000)
  await page.waitForTimeout(300)
  report.lost.afterReconnect = await alerts(page)
  report.lost.interruptedShot = await shot(page, `${tag}-04-interrupted.png`, false)
  report.lost.postsAfterStop = posts(log).length - postsBefore

  // 3) Quick restart mid-run → polling recovers without a click.
  await startSlowRun(page)
  const postsBefore3 = posts(log).length
  stopApi()
  await page.waitForTimeout(2500)
  await startApi()
  await waitSettled(page, 20000)
  await page.waitForTimeout(300)
  report.autoRecover = { alerts: await alerts(page), reconnectButton: await page.getByRole("button", { name: t.reconnect }).count(), postsAfterStop: posts(log).length - postsBefore3, shot: await shot(page, `${tag}-05-auto-recovered-interrupted.png`, false) }
  const latest = await fetch(APP + "api/generations/latest").then((r) => r.json())
  report.serverLatest = { status: latest.latest.status, error: latest.latest.error }
  report.totalPosts = log.requests.filter((r) => r.method === "POST").map((r) => r.path)
  report.consoleErrors = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
