// Keyboard and focus: first-invalid focus opens a collapsed section; chips
// move focus into the panel; "+" menu is keyboard operable; tab reaches the
// send button with a visible ring; gallery radios take arrow keys; focus
// lands on the result heading after send; reduced motion is honoured.
// The partial report is printed even when a step fails.
// Usage: node keyboard.mjs <uz|ru> [width]
import { T, launch, openApp, pickGallery, posts, sendButton, sendState, shot, uploadProduct, waitActive, waitApiIdle, waitUploaded } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `keyboard-${width}-${locale}`
const t = T[locale]
const browser = await launch()
const report = { tag }
const active = (page) => page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { id: a.id || null, tag: a.tagName, name: (a.getAttribute("aria-label") ?? a.textContent ?? "").trim().slice(0, 50), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, hidden: a.closest("[hidden]") !== null, inView: r.top >= 0 && r.bottom <= window.innerHeight } })
const sectionOpen = (page, id) => page.evaluate((id) => !document.getElementById(`panel-${id}-content`)?.hidden, id)
// Trigger text starts with the sr-only step label ("2-qadam. " / "Шаг 2. ").
const SECTION_NAMES = { product: /Mahsulot|Продукт/, inspiration: /(qadam\.|Шаг \d\.)\s*(Ilhom|Референс)/, details: /Ko‘rsatmalar|Инструкции/ }
async function setSection(page, id, open) {
  const trigger = page.locator(`h3 > button[aria-expanded="${open ? "false" : "true"}"]`, { hasText: SECTION_NAMES[id] })
  if (await trigger.count()) await trigger.first().click()
  await page.waitForTimeout(250)
}

try {
  await waitApiIdle()
  const { page, log } = await openApp(browser, { width, locale })

  // 1) Collapse all sections, press send with nothing filled: the product
  //    section opens and its drop area is focused; the chips show invalid.
  for (const id of ["product", "inspiration", "details"]) await setSection(page, id, false)
  report.allCollapsed = { product: await sectionOpen(page, "product"), inspiration: await sectionOpen(page, "inspiration"), details: await sectionOpen(page, "details") }
  report.collapsedShot = await shot(page, `${tag}-01-collapsed.png`, false)
  await sendButton(page, locale).click()
  await page.waitForTimeout(400)
  report.firstInvalid = { ...(await active(page)), productOpen: await sectionOpen(page, "product"), inspirationStillClosed: !(await sectionOpen(page, "inspiration")), invalidChips: await page.locator('[data-slot="input-group-addon"] button[aria-invalid="true"]').count(), summary: await page.evaluate(() => [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent.trim()).find((s) => /maydon|пол/.test(s)) ?? null), posts: posts(log).length }
  report.firstInvalidShot = await shot(page, `${tag}-02-first-invalid.png`, false)

  // 2) Fill product and inspiration (section opened for the click), keep
  //    details collapsed; send → the details section opens and the
  //    product-name field is focused.
  await uploadProduct(page)
  await waitUploaded(page, 1)
  await setSection(page, "inspiration", true)
  await pickGallery(page, locale, 3)
  await page.locator("#brief-creativeInstructions").fill("Keyboard test")
  report.beforeDetails = { detailsOpen: await sectionOpen(page, "details") }
  await sendButton(page, locale).click()
  await page.waitForTimeout(400)
  report.detailsInvalid = { ...(await active(page)), detailsOpen: await sectionOpen(page, "details"), posts: posts(log).length }
  report.detailsInvalidShot = await shot(page, `${tag}-03-details-invalid.png`, false)

  // 3) Chips: collapse the product section, Enter on the product chip opens
  //    it and focuses the Replace button.
  await setSection(page, "product", false)
  const productChip = page.locator('[data-slot="input-group-addon"][data-align="block-start"] button').first()
  await productChip.focus()
  await page.keyboard.press("Enter")
  await page.waitForTimeout(400)
  report.chipFocus = { ...(await active(page)), productOpen: await sectionOpen(page, "product") }

  // 4) "+" menu by keyboard: open with Enter, arrow to the gallery item,
  //    Enter opens the gallery dialog; arrows move the radios; Escape closes.
  await page.getByRole("button", { name: t.addImage }).focus()
  await page.keyboard.press("Enter")
  await page.getByRole("menu").waitFor()
  await page.waitForTimeout(300)
  report.menuItems = await page.getByRole("menuitem").allInnerTexts()
  report.menuShot = await shot(page, `${tag}-04-add-menu.png`, false)
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await page.getByRole("dialog").waitFor()
  report.menuOpensGallery = await page.getByRole("dialog").getByRole("radio").count()
  await page.getByRole("dialog").getByRole("radio").first().focus()
  await page.keyboard.press("ArrowRight")
  report.galleryArrow = await page.evaluate(() => document.activeElement.getAttribute("aria-labelledby"))
  report.galleryDialogShot = await shot(page, `${tag}-05-gallery-dialog.png`, false)
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "detached" })

  // 5) Tab from the textarea reaches "+" then the send button with a ring.
  await page.locator("#brief-productName").fill("Rose")
  await page.locator("#brief-creativeInstructions").focus()
  await page.keyboard.press("Tab")
  const afterTab1 = await active(page)
  await page.keyboard.press("Tab")
  const afterTab2 = await active(page)
  report.tabOrder = [afterTab1, afterTab2]
  report.sendFocusShot = await shot(page, `${tag}-06-send-focus.png`, false)

  // 6) Space on the focused send button starts a run; focus moves to the
  //    result heading; the button stays focusable while disabled.
  await page.keyboard.press("Space")
  await waitActive(page)
  await page.waitForTimeout(300)
  report.afterSend = { ...(await active(page)), posts: posts(log).length, send: await sendState(page) }
  await page.locator('[data-slot="input-group-addon"][data-align="block-end"] button').last().focus()
  report.disabledSendFocusable = await active(page)

  // 7) Reduced motion: the stage spinner has a ~0 animation duration.
  await page.emulateMedia({ reducedMotion: "reduce" })
  report.reducedMotion = await page.evaluate(() => { const s = document.querySelector('li[aria-current="step"] [data-slot="spinner"]'); return s ? getComputedStyle(s).animationDuration : null })
  report.consoleErrors = log.console
} catch (error) {
  report.error = String(error).split("\n")[0]
} finally {
  await browser.close()
  console.log(JSON.stringify(report, null, 2))
}
