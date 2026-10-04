// Phone (390) chrome: the Sheet nav, language switch in the sheet, touch
// targets, overflow on both pages, and the Inspiration page flow.
// Usage: node mobile.mjs <uz|ru> [width]
import { APP, T, launch, openApp, overflow, shot, smallTargets } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 390)
const tag = `mobile-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
try {
  const { page, log } = await openApp(browser, { width, locale })
  report.createOverflowPx = await overflow(page)
  report.createSmallTargets = await smallTargets(page)
  await page.getByRole("button", { name: t.menu }).click()
  const sheet = page.getByRole("dialog")
  await sheet.waitFor()
  // Let the slide-in finish before measuring and shooting.
  await page.waitForTimeout(400)
  report.sheet = { title: await sheet.locator('[data-slot="sheet-title"]').innerText(), links: await sheet.getByRole("link").allInnerTexts(), status: await sheet.locator("p").nth(1).innerText().catch(() => null), smallTargets: await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] a, [role="dialog"] button')].map((n) => ({ name: (n.getAttribute("aria-label") ?? n.textContent).trim().slice(0, 30), h: Math.round(n.getBoundingClientRect().height) })).filter((x) => x.h < 44)) }
  report.sheetShot = await shot(page, `${tag}-01-sheet.png`, false)
  await sheet.getByRole("link", { name: /Ilhom|Референсы/ }).click()
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await page.waitForTimeout(300)
  report.inspiration = { hash: await page.evaluate(() => location.hash), overflowPx: await overflow(page), smallTargets: await smallTargets(page), shot: await shot(page, `${tag}-02-inspiration.png`, false), fullShot: await shot(page, `${tag}-02-inspiration-full.png`, true) }
  // Pick a tile and apply it: lands on Create post with the pick focused.
  await page.getByRole("radio").nth(4).click()
  await page.getByRole("button", { name: t.useInspiration }).click()
  await page.waitForTimeout(500)
  report.afterUse = { hash: await page.evaluate(() => location.hash), focused: await page.evaluate(() => document.activeElement.id || document.activeElement.tagName), chip: await page.locator('[data-slot="input-group-addon"][data-align="block-start"] button').nth(1).innerText(), shot: await shot(page, `${tag}-03-after-use.png`, false) }
  report.consoleErrors = log.console
  report.url = APP
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
