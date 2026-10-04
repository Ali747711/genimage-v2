// Composer-on-the-fold check: fresh load at <width>x<height> in a state,
// then the vertical stack (header, eyebrow, frame, caption, composer, send)
// against the viewport height. States: completed (server latest), empty
// (MOCKED /latest = nothing), active (a real slow fixture run).
// Usage: node fix-composer.mjs <width> <height> <uz|ru> <completed|empty|active> [tag]
import { chromium } from "/Users/mac/.npm/_npx/86170c4cd1c5da32/node_modules/playwright/index.mjs"

import { APP, EVIDENCE, T, fillBrief, pickGallery, sendButton, setLocale, uploadProduct, waitActive, waitApiIdle, waitOnline, waitUploaded } from "./lib.mjs"

const width = Number(process.argv[2] ?? 1440)
const height = Number(process.argv[3] ?? 900)
const locale = process.argv[4] ?? "uz"
const state = process.argv[5] ?? "completed"
const tag = process.argv[6] ?? `fix-composer-${width}x${height}-${locale}-${state}`
const browser = await chromium.launch({ channel: "chrome", headless: true })
const report = { tag, viewport: `${width}x${height}` }

// Runs inside the page, so the helper lives inside the function.
const measure = () => {
  const box = (sel) => {
    const n = document.querySelector(sel)
    if (!n) return null
    const r = n.getBoundingClientRect()
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), width: Math.round(r.width) }
  }
  return {
    header: box("main header"),
    eyebrow: box("#result-heading"),
    frame: box('section[aria-labelledby="result-heading"] .aspect-\\[4\\/5\\]'),
    caption: box('section[aria-labelledby="result-heading"] > p'),
    composerLabel: box('label[for="brief-creativeInstructions"]'),
    composer: box('[data-slot="input-group"]'),
    send: box('[data-slot="input-group-addon"][data-align="block-end"] button:last-child'),
    notice: box("#composer-notice"),
    scrollY: window.scrollY,
    innerHeight: window.innerHeight,
  }
}

async function freshLoad(context) {
  const page = await context.newPage()
  if (state === "empty") {
    await page.route("**/api/generations/latest", (route) => route.fulfill({ status: 200, json: { latest: null, latestSuccessful: null } }))
  }
  await page.goto(APP)
  await page.evaluate(() => sessionStorage.clear())
  await page.goto(APP)
  await waitOnline(page)
  if (locale === "ru") await setLocale(page, "ru")
  return page
}

try {
  await waitApiIdle()
  if (state === "active") {
    // Start a real slow run in a throwaway tab, then measure a fresh load.
    const prep = await browser.newContext({ viewport: { width, height } })
    const page = await prep.newPage()
    await page.goto(APP)
    await page.evaluate(() => sessionStorage.clear())
    await page.goto(APP)
    await waitOnline(page)
    await uploadProduct(page)
    await waitUploaded(page, 1)
    await pickGallery(page, "uz", 2)
    await fillBrief(page, { instructions: "Slow scene for the fold check [fixture:slow]" })
    await sendButton(page, "uz").click()
    await waitActive(page)
    await prep.close()
  }
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await freshLoad(context)
  await page.waitForTimeout(500)
  report.boxes = await page.evaluate(measure)
  report.sendFullyVisible = report.boxes.send ? report.boxes.send.bottom <= height : null
  report.composerFullyVisible = report.boxes.composer ? report.boxes.composer.bottom <= height : null
  report.stateSeen = await page.evaluate(() => document.querySelector('li[aria-current="step"]') ? "active" : document.querySelector('section[aria-labelledby="result-heading"] figure img') ? "completed" : "empty")
  await page.screenshot({ path: `${EVIDENCE}${tag}.png`, fullPage: false })
  report.shot = `${tag}.png`
  report.mockedLatest = state === "empty"
  report.locale = locale
  report.t = T[locale].generate
  await context.close()
  if (state === "active") await waitApiIdle()
} catch (error) {
  report.error = String(error).split("\n")[0]
} finally {
  await browser.close()
  console.log(JSON.stringify(report, null, 2))
}
