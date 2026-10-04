// Keyboard and focus: Generate by keyboard, focus lands on the result heading,
// the prompt toggle and Copy work by keyboard, and the new notice buttons
// (Reconnect, Resend) are reachable with a visible focus ring.
import { EVIDENCE, T, fillBrief, launch, openApp, pickGallery, shot, startApi, stopApi, uploadProduct, waitApiIdle, waitSettled, waitUploaded } from "./lib.mjs"

const t = T.uz
const browser = await launch()
const report = {}

async function tabTo(page, name, max = 80) {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab")
    const label = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "")
    if (label === name) return i + 1
  }
  return null
}

const focusStyle = (page) => page.evaluate(() => {
  const el = document.activeElement
  const style = getComputedStyle(el)
  return { matchesFocusVisible: el.matches(":focus-visible"), boxShadow: style.boxShadow, outline: `${style.outlineStyle} ${style.outlineWidth}` }
})

try {
  await waitApiIdle()
  const { page, context, log } = await openApp(browser, { width: 1440, permissions: ["clipboard-read", "clipboard-write"] })
  await uploadProduct(page)
  await waitUploaded(page, 1)
  await pickGallery(page, "uz", 6)
  await fillBrief(page)
  await page.locator("#brief-creativeInstructions").focus()
  report.tabsToGenerate = await tabTo(page, t.generate)
  report.generateFocus = await focusStyle(page)
  await page.keyboard.press("Enter")
  await page.waitForTimeout(400)
  report.focusAfterGenerate = await page.evaluate(() => document.activeElement?.id)
  await waitSettled(page)
  report.tabsToPromptToggle = await tabTo(page, t.promptToggle)
  await page.keyboard.press("Enter")
  report.tabsToCopy = await tabTo(page, t.copy, 10)
  await page.keyboard.press("Enter")
  await page.waitForTimeout(300)
  report.copiedByKeyboard = (await page.evaluate(() => navigator.clipboard.readText())).length > 0
  report.keyboardShot = await shot(page, "t4-kbd-1440-uz-01-copy-focused.png", false)

  // Resend: an unconfirmed submission (network failure injected).
  await page.route("**/api/generations", (route) => (route.request().method() === "POST" ? route.abort("failed") : route.continue()))
  await page.getByRole("button", { name: t.generate, exact: true }).click()
  await page.getByRole("button", { name: t.resend }).waitFor()
  await page.unroute("**/api/generations")
  await page.locator("#result-heading").focus()
  report.tabsToResend = await tabTo(page, t.resend, 10)
  report.resendFocus = await focusStyle(page)
  report.resendShot = await shot(page, "t4-kbd-1440-uz-02-resend-focused.png", false)
  await page.keyboard.press("Enter")
  await waitSettled(page)
  report.postsForResendFlow = log.requests.filter((r) => r.method === "POST" && r.path === "/api/generations").map((r) => r.key)
  await context.close()

  // Reconnect: backend down at load.
  stopApi()
  const down = await openApp(browser, { width: 1440 })
  await down.page.getByRole("button", { name: t.reconnect }).waitFor()
  await down.page.locator("#result-heading").focus()
  report.tabsToReconnect = await tabTo(down.page, t.reconnect, 10)
  report.reconnectFocus = await focusStyle(down.page)
  report.reconnectIcon = await down.page.evaluate(() => {
    const button = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Qayta ulanish")
    const svg = button?.querySelector("svg")
    return { spinnerSlot: svg?.getAttribute("data-slot") ?? null, animated: svg ? getComputedStyle(svg).animationName : null }
  })
  await down.page.evaluate(() => document.activeElement.scrollIntoView({ block: "center" }))
  await down.page.locator(":focus").screenshot({ path: EVIDENCE + "t4-kbd-1440-uz-03-reconnect-focused-zoom.png", scale: "device" })
  report.reconnectShot = await shot(down.page, "t4-kbd-1440-uz-03-reconnect-focused.png", false)
  await startApi()
  await down.page.keyboard.press("Enter")
  await down.page.waitForFunction(() => !document.querySelector('[role="status"] button'), null, { timeout: 8000 }).catch(() => {})
  report.consoleErrors = [...log.console, ...down.log.console].filter((c) => !c.includes("Failed to load resource"))
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
