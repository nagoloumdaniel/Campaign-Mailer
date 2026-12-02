// Regenerates the social preview and the app icons from the logo's own paths.
//
//   node scripts/generate-brand-assets.mjs
//
// One script, so no derivative is ever edited by hand. The drawing below is the
// one in frontend/src/components/layout/Logo.tsx and frontend/public/favicon.svg.
// Chromium renders oklch to plain sRGB pixels, and its PNGs carry no gAMA,
// cHRM or iCCP block, so Safari does not shift the hue.

import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

import { chromium } from 'playwright'

const out = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'frontend',
  'public',
)

const MARK = `
  <rect x="5.6" y="3.6" width="4.2" height="7.2" rx="1.7" />
  <rect x="10.6" y="3.6" width="4.2" height="7.2" rx="1.7" />
  <rect x="15.6" y="3.6" width="4.2" height="11.4" rx="1.7" />
  <rect x="20.6" y="3.6" width="4.2" height="11.4" rx="1.7" />
  <path d="M7.6 12.2H12.8a2 2 0 0 1 2 2v.4a1.8 1.8 0 0 0 1.8 1.8H24.4a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H18.8v5.4a.85.85 0 0 1-1.5.55L12.5 23.4H7.6a2 2 0 0 1-2-2V14.2a2 2 0 0 1 2-2Z" />`

const INK = 'oklch(21% 0.015 264)'
const MUTED = 'oklch(50% 0.013 264)'
const ACCENT = 'oklch(54% 0.17 262)'
const CANVAS = 'oklch(98.4% 0.003 264)'

const og = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Space+Grotesk:wght@600;700&display=swap">
<style>
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;background:${CANVAS};color:${INK};font-family:'Inter',system-ui,sans-serif;
    display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;position:relative;overflow:hidden}
  .brand{display:flex;align-items:center;gap:18px;font:600 34px 'Space Grotesk',sans-serif;letter-spacing:-.01em}
  .brand svg{width:56px;height:56px;fill:${INK}}
  h1{font:700 68px/1.04 'Space Grotesk',sans-serif;letter-spacing:-.025em;max-width:1040px}
  h1 span{color:${ACCENT}}
  p{font-size:30px;line-height:1.4;color:${MUTED};margin-top:26px;max-width:860px}
  .ghost{position:absolute;right:-70px;bottom:-90px;width:520px;height:520px;fill:${INK};opacity:.045}
</style></head><body>
  <svg class="ghost" viewBox="0 0 32 32" aria-hidden="true">${MARK}</svg>
  <div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true">${MARK}</svg>Campaign Mailer</div>
  <div><h1>Vos campagnes d’e-mails, envoyées <span>depuis votre Gmail.</span></h1>
  <p>Un message, une liste de contacts, des envois étalés sur plusieurs jours.</p></div>
</body></html>`

const icon = (size, radius) => `<!doctype html><html><head><style>
  *{margin:0}
  body{width:${size}px;height:${size}px;background:${INK};border-radius:${radius}px;display:flex;align-items:center;justify-content:center}
  svg{width:${Math.round(size * 0.62)}px;height:${Math.round(size * 0.62)}px;fill:${CANVAS}}
</style></head><body><svg viewBox="0 0 32 32">${MARK}</svg></body></html>`

const browser = await chromium.launch()
await mkdir(out, { recursive: true })

async function shot(html, width, height, file, transparent = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  })
  await page.setContent(html, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(out, file), omitBackground: transparent })
  await page.close()
}

await shot(og, 1200, 630, 'og-image.png')
// The apple icon is square: iOS rounds it. The manifest icons are rounded.
await shot(icon(180, 0), 180, 180, 'apple-touch-icon.png')
await shot(icon(192, 40), 192, 192, 'icon-192.png', true)
await shot(icon(512, 108), 512, 512, 'icon-512.png', true)

await browser.close()
console.log('Wrote og-image.png, apple-touch-icon.png, icon-192.png, icon-512.png')
