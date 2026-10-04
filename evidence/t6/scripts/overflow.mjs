// Lists elements whose right edge passes the viewport (horizontal overflow).
// Usage: node overflow.mjs <width> <uz|ru> [hash]
import { APP, launch, openApp, overflow } from "./lib.mjs"

const width = Number(process.argv[2] ?? 390)
const locale = process.argv[3] ?? "uz"
const hash = process.argv[4] ?? ""
const browser = await launch()
try {
  const { page } = await openApp(browser, { width, locale })
  if (hash) { await page.goto(APP + hash); await page.waitForTimeout(400) }
  const px = await overflow(page)
  const culprits = await page.evaluate(() => {
    const vw = window.innerWidth
    return [...document.querySelectorAll("body *")]
      .map((n) => ({ n, r: n.getBoundingClientRect() }))
      .filter(({ r }) => r.right > vw + 1 && r.width > 0)
      .slice(0, 12)
      .map(({ n, r }) => ({ tag: n.tagName, slot: n.getAttribute("data-slot"), cls: (n.className?.baseVal ?? n.className ?? "").toString().slice(0, 90), right: Math.round(r.right), width: Math.round(r.width), text: (n.textContent ?? "").trim().slice(0, 30) }))
  })
  console.log(JSON.stringify({ width, locale, hash, overflowPx: px, culprits }, null, 2))
} finally {
  await browser.close()
}
