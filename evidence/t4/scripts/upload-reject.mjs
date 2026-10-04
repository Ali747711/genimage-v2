// Upload rejections: which bad files reach the server (client checks pass)
// and how a server rejection is shown. The previous valid image must stay.
// Usage: node upload-reject.mjs <uz|ru> [width]
import { readFileSync } from "node:fs"

import { API, INPUTS, launch, openApp, pickGallery, posts, shot, uploadProduct, waitUploaded } from "./lib.mjs"

const locale = process.argv[2] ?? "uz"
const width = Number(process.argv[3] ?? 1440)
const tag = `t4-upload-${width}-${locale}`
const browser = await launch()
const report = { tag, product: {}, inspiration: {} }

async function slotState(page, index) {
  return page.evaluate((i) => {
    const slot = document.querySelectorAll('input[type=file]')[i]?.parentElement
    const error = slot?.querySelector('[role="alert"]')?.innerText.replace(/\n+/g, " | ") ?? null
    const kept = slot?.querySelector('[data-upload-state="uploaded"] img, [data-slot="attachment"][data-state="done"] img')
    return { error, keptImage: kept?.getAttribute("src") ?? null }
  }, index)
}

try {
  const { page, log } = await openApp(browser, { width, locale })
  await uploadProduct(page)
  await waitUploaded(page, 1)
  const goodSrc = await page.locator('[data-upload-state="uploaded"] img').getAttribute("src")
  report.product.goodPreviewIsObjectUrl = goodSrc.startsWith("blob:")

  for (const file of ["truncated.png", "corrupt-idat.png", "truncated.jpg", "gif-renamed.png"]) {
    const before = posts(log, "/api/assets").length
    const responsesBefore = log.responses.length
    await page.locator("input[type=file]").first().setInputFiles(INPUTS + file)
    await page.waitForTimeout(1500)
    const state = await slotState(page, 0)
    report.product[file] = {
      reachedServer: posts(log, "/api/assets").length - before,
      serverStatus: log.responses.slice(responsesBefore).map((r) => r.status),
      error: state.error,
      previousImageKept: state.keptImage === goodSrc,
    }
    // Dismiss the message before the next file.
    await page.getByRole("button", { name: /Xabarni yopish|Закрыть сообщение/ }).first().click().catch(() => {})
  }

  // The client decode check rejects all of these first (no upload). To show
  // the UI for a SERVER rejection, inject the real server's answer for a
  // corrupt file (fetched from the fixture API) into the next upload.
  const realCorrupt = await fetch(API + "/assets", { method: "POST", headers: { Origin: "http://127.0.0.1:5173" }, body: (() => { const f = new FormData(); f.append("role", "product"); f.append("file", new Blob([readFileSync(INPUTS + "cand-idat-crc.png")], { type: "image/png" }), "cand-idat-crc.png"); return f })() })
  const corruptBody = await realCorrupt.json()
  report.realServerAnswerForCorruptFile = { status: realCorrupt.status, code: corruptBody.error?.code }
  const injected = [
    ["INJECTED-real-400-corrupt", (route) => route.fulfill({ status: realCorrupt.status, json: corruptBody })],
    ["MOCKED-413-file_too_large", (route) => route.fulfill({ status: 413, json: { error: { code: "file_too_large", message: "mock" } } })],
    ["MOCKED-network-failure", (route) => route.abort("connectionreset")],
  ]
  for (const [index, [label, handler]] of injected.entries()) {
    let intercepted = 0
    await page.route("**/api/assets", (route) => { intercepted += 1; return handler(route) })
    // A distinct file each time: re-selecting the same file fires no change.
    await page.locator("input[type=file]").first().setInputFiles(INPUTS + `inj-${index + 1}.jpg`)
    await page.waitForTimeout(1200)
    const state = await slotState(page, 0)
    report.product[label] = { intercepted, error: state.error, previousImageKept: state.keptImage === goodSrc }
    report.product[label].shot = await shot(page, `${tag}-01-${label}.png`, false)
    await page.unroute("**/api/assets")
    await page.getByRole("button", { name: /Xabarni yopish|Закрыть сообщение/ }).first().click().catch(() => {})
  }

  // Inspiration slot: a gallery pick stays when an upload is rejected.
  await pickGallery(page, locale, 0)
  const before = posts(log, "/api/assets").length
  await page.route("**/api/assets", (route) => route.fulfill({ status: realCorrupt.status, json: corruptBody }))
  await page.locator("input[type=file]").nth(1).setInputFiles(INPUTS + "inj-4.jpg")
  await page.waitForTimeout(1500)
  await page.unroute("**/api/assets")
  report.inspiration = {
    reachedServer: posts(log, "/api/assets").length - before,
    error: await page.evaluate(() => document.querySelectorAll('input[type=file]')[1]?.parentElement?.querySelector('[role="alert"]')?.innerText.replace(/\n+/g, " | ") ?? null),
    galleryPickKept: await page.locator("#inspiration-gallery-change").count(),
    shot: await shot(page, `${tag}-02-INJECTED-rejected-inspiration-gallery-kept.png`, false),
  }
  report.generationPosts = posts(log).length
  report.consoleErrors = log.console
} finally {
  await browser.close()
}
console.log(JSON.stringify(report, null, 2))
