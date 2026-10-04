// T4 browser checks: shared helpers. Isolated headless Chrome per run, so the
// shared MCP browsers are never touched. Fixture API only (127.0.0.1:3001).
import { execSync } from "node:child_process"
import { readFileSync } from "node:fs"

import { chromium } from "/Users/mac/.npm/_npx/86170c4cd1c5da32/node_modules/playwright/index.mjs"

export const APP = "http://127.0.0.1:5173/"
export const API = "http://127.0.0.1:3001/api"
export const EVIDENCE = "/Users/mac/Desktop/Projects/genImage/v2/evidence/t4/"
export const INPUTS = EVIDENCE + "inputs/"
export const VIEWPORTS = { 1440: { width: 1440, height: 900 }, 768: { width: 768, height: 1024 }, 390: { width: 390, height: 844 } }

export async function launch() {
  return chromium.launch({ channel: "chrome", headless: true })
}

/** A fresh context + page with an /api request log and a console error log. */
export async function openApp(browser, { width = 1440, locale = "uz", permissions = [] } = {}) {
  const context = await browser.newContext({ viewport: VIEWPORTS[width], acceptDownloads: true })
  if (permissions.length) await context.grantPermissions(permissions, { origin: APP.slice(0, -1) })
  const page = await context.newPage()
  const log = { requests: [], responses: [], console: [] }
  page.on("request", (r) => {
    const u = new URL(r.url())
    if (!u.pathname.startsWith("/api/")) return
    const entry = { method: r.method(), path: u.pathname, key: r.headers()["idempotency-key"] ?? null, origin: null, body: r.method() === "POST" && u.pathname === "/api/generations" ? r.postData() : undefined }
    log.requests.push(entry)
    // Origin is added by the network stack; only allHeaders() sees it.
    if (r.method() === "POST") r.allHeaders().then((h) => { entry.origin = h.origin ?? null }).catch(() => {})
  })
  page.on("response", (r) => {
    const u = new URL(r.url())
    if (u.pathname.startsWith("/api/") && r.request().method() === "POST") log.responses.push({ path: u.pathname, status: r.status() })
  })
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.console.push(`${m.type()}: ${m.text()}`) })
  page.on("pageerror", (e) => log.console.push(`pageerror: ${e.message}`))
  await page.goto(APP)
  await waitOnline(page)
  if (locale === "ru") await setLocale(page, "ru")
  return { context, page, log }
}

export async function waitOnline(page) {
  // The first config/latest read is done once the skeleton is gone.
  await page.waitForFunction(() => !document.querySelector('[data-slot="skeleton"]'), null, { timeout: 10000 })
}

export async function setLocale(page, locale) {
  const label = locale === "ru" ? "Русский" : "O‘zbekcha"
  const toggle = page.getByRole("button", { name: label, exact: true }).or(page.getByRole("radio", { name: label, exact: true }))
  if (await toggle.first().isVisible().catch(() => false)) {
    await toggle.first().click()
  } else {
    // Phone: the sidebar lives in a sheet.
    await page.getByRole("button", { name: /Menyuni|Открыть/ }).first().click()
    await page.getByRole("dialog").getByText(label, { exact: true }).click()
    await page.keyboard.press("Escape")
  }
  await page.waitForFunction((l) => document.documentElement.lang === (l === "ru" ? "ru" : "uz-Latn"), locale)
}

export const T = {
  uz: { generate: "Yaratish", gallery: "Galereyadan tanlash", useInspiration: "Shu namunani ishlatish", download: "Yuklab olish", promptToggle: "Yaratilgan prompt", copy: "Nusxa olish", another: "Yana yaratish", tryAgain: "Qayta urinish", reconnect: "Qayta ulanish", resend: "Qayta yuborish", done: "Post tayyor." },
  ru: { generate: "Сгенерировать", gallery: "Выбрать из галереи", useInspiration: "Использовать этот референс", download: "Скачать", promptToggle: "Сгенерированный промпт", copy: "Копировать", another: "Сгенерировать ещё", tryAgain: "Попробовать снова", reconnect: "Переподключиться", resend: "Отправить повторно", done: "Пост готов." },
}

export async function uploadProduct(page, file = "product.png") {
  await page.locator('input[type=file]').first().setInputFiles(INPUTS + file)
}

export async function pickGallery(page, locale, index = 2) {
  await page.getByRole("button", { name: T[locale].gallery }).first().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByRole("radio").nth(index).click()
  await dialog.getByRole("button", { name: T[locale].useInspiration }).click()
  await page.getByRole("dialog").waitFor({ state: "detached" })
}

export async function fillBrief(page, { instructions = "Pink floral editorial scene", exact = "Yangi atir — 250 000 so‘m" } = {}) {
  await page.locator("#brief-productName").fill("Rose Eau Parfum")
  await page.locator("#brief-offerDetails").fill("50 ml, 250 000 so‘m")
  await page.locator("#brief-exactText").fill(exact)
  await page.locator("#brief-creativeInstructions").fill(instructions)
}

export async function waitUploaded(page, count) {
  await page.waitForFunction((n) => document.querySelectorAll('[data-upload-state="uploaded"]').length === n, count, { timeout: 10000 })
}

/** Waits until the latest request reached a terminal status. */
export async function waitSettled(page, timeout = 30000) {
  await page.waitForFunction(() => !document.querySelector('li[aria-current="step"]') && !document.querySelector('[data-slot="skeleton"]'), null, { timeout })
}

export async function waitActive(page, timeout = 8000) {
  await page.waitForSelector('li[aria-current="step"]', { timeout })
}

export function posts(log, path = "/api/generations") {
  return log.requests.filter((r) => r.method === "POST" && r.path === path)
}

export async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
}

export async function shot(page, name, fullPage = true) {
  await page.screenshot({ path: EVIDENCE + name, fullPage })
  return name
}

/** PNG width/height from the IHDR chunk. */
export function pngSize(path) {
  const bytes = readFileSync(path)
  const signature = bytes.subarray(0, 8).toString("hex")
  return { png: signature === "89504e470d0a1a0a", width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), bytes: bytes.length }
}

/** Starts a generation outside the browser (another client), for busy checks. */
export async function apiStartSlowRun() {
  const product = await fetch(`${API}/assets`, { method: "POST", headers: { Origin: "http://127.0.0.1:5173" }, body: (() => { const f = new FormData(); f.append("role", "product"); f.append("file", new Blob([readFileSync(INPUTS + "product.png")], { type: "image/png" }), "product.png"); return f })() }).then((r) => r.json())
  const res = await fetch(`${API}/generations`, { method: "POST", headers: { Origin: "http://127.0.0.1:5173", "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ productAssetId: product.id, inspiration: { galleryId: "oval-mirror" }, seller: { productName: "Other client", creativeInstructions: "Slow run [fixture:slow]", posterLanguage: "uz" } }) })
  return { status: res.status, body: await res.json() }
}

export async function waitApiIdle(timeout = 60000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const latest = await fetch(`${API}/generations/latest`).then((r) => r.json()).catch(() => null)
    const status = latest?.latest?.status
    if (status && !["preparing_prompt", "generating_image", "saving_result"].includes(status)) return status
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error("API still busy")
}

const BACKEND = "/Users/mac/Desktop/Projects/genImage/v2/backend"
export function stopApi() {
  execSync("tmux kill-session -t genimage-api-fixture")
}
export async function startApi() {
  execSync(`tmux new-session -d -s genimage-api-fixture "cd ${BACKEND} && node dist/main.fixture.js"`)
  const end = Date.now() + 30000
  while (Date.now() < end) {
    const ok = await fetch(`${API}/config`).then((r) => r.ok).catch(() => false)
    if (ok) return
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error("fixture API did not come back")
}
