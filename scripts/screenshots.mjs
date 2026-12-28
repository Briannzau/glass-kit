// Captures the demo at 1440 and 390 into docs/screenshots/.
//   npm run dev            (demo on :3200)
//   CHROMIUM_PATH=... node scripts/screenshots.mjs [baseUrl]
// Needs playwright-core (root devDependency) and a Chromium: `npx playwright install chromium`, or
// point CHROMIUM_PATH at any Chrome/Chromium binary.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:3200'
const out = new URL('../docs/screenshots/', import.meta.url).pathname
mkdirSync(`${out}backgrounds`, { recursive: true })
const TEMPLATES = ['aurora', 'prism', 'noir', 'sunset', 'ocean', 'matcha', 'candy', 'mono']
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

// Shots run three at a time. JPEG keeps the repo small: `npx github:...` downloads all of it.
const waiting = []
const failed = []
// One retry per shot: on a loaded machine a single capture can stall. A shot that fails twice is
// listed at the end instead of stopping the run.
// Pass part of a file name to redo only those: node scripts/screenshots.mjs http://localhost:3200 aurora-dark
const only = process.argv[3] ?? ''
const shot = (path, file, options) => void (file.includes(only) && waiting.push([path, file, options]))
async function take(...args) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await capture(...args)
    } catch (e) {
      if (attempt === 2) { failed.push(args[1]); console.error(`FAILED ${args[1]}: ${e.message.split('\n')[0]}`) }
    }
  }
}

async function capture(path, file, { width = 1440, height = 900, fullPage = false, before } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width < 768, hasTouch: width < 768 })
  const page = await ctx.newPage()
  // 'load' + a fixed settle: WebGL backgrounds can keep the network busy, so never wait for idle.
  page.setDefaultTimeout(30000)
  // Motion off: scenes hold one finished frame, so shots don't depend on how fast this machine draws.
  const url = new URL(path, base)
  if (!url.searchParams.has('motion')) url.searchParams.set('motion', 'off')
  await page.goto(url.href, { waitUntil: 'load' })
  await page.waitForTimeout(3000)
  if (before) await before(page)
  try {
    await page.screenshot({ path: out + file, type: 'jpeg', quality: 84, fullPage, timeout: 60000 })
  } finally {
    await ctx.close()
  }
  console.log(file)
}

for (const t of TEMPLATES) {
  for (const mode of ['dark', 'light']) {
    shot(`/?theme=${t}-${mode}`, `dashboard-${t}-${mode}-1440.jpg`)
    shot(`/?theme=${t}-${mode}`, `dashboard-${t}-${mode}-390.jpg`, { width: 390, height: 844 })
  }
}
for (const bg of ['static', 'blobs', 'glyph', 'mesh-shader', 'waves', 'silk', 'liquid', 'fluted', 'horizon', 'aurora', 'strands', 'spiral', 'tide']) {
  shot(`/?theme=aurora-dark&bg=${bg}`, `backgrounds/${bg}-aurora-dark-1440.jpg`)
  shot(`/?theme=prism-light&bg=${bg}`, `backgrounds/${bg}-prism-light-1440.jpg`)
}
for (const t of TEMPLATES) shot(`/?theme=${t}-light&bg=glyph`, `backgrounds/glyph-${t}-light-390.jpg`, { width: 390, height: 844 })
shot('/?theme=aurora-dark', 'hero.jpg', { height: 860 })
shot('/dashboards?theme=aurora-dark', 'dashboards-1440.jpg', { fullPage: true })
shot('/dashboards?theme=aurora-light', 'dashboards-390.jpg', { width: 390, height: 844 })
shot('/components?theme=aurora-dark', 'components-1440.jpg', { fullPage: true })
shot('/appearance?theme=aurora-dark', 'appearance-1440.jpg', { fullPage: true })
shot('/?theme=contrast-light&motion=off', 'calendar-week-1440.jpg', { fullPage: true })
shot('/appearance?theme=aurora-dark&bg=strands#background', 'appearance-background-1440.jpg')
shot('/appearance?theme=paper-light', 'appearance-390.jpg', { width: 390, height: 844 })
shot('/?theme=ocean-dark', 'edit-layout-1440.jpg', { before: async (p) => { await p.getByRole('button', { name: 'Edit layout' }).click(); await p.waitForTimeout(400) } })
shot('/?theme=ocean-dark', 'add-tile-1440.jpg', { before: async (p) => { await p.getByRole('button', { name: 'Edit layout' }).click(); await p.getByRole('button', { name: 'Add tile' }).click(); await p.waitForTimeout(1200) } })
shot('/?theme=candy-light', 'dashboard-candy-light-390-full.jpg', { width: 390, height: 844, fullPage: true })
shot('/phone?theme=matcha-light', 'phone-1440.jpg', { height: 1000 })
// Charts fill one-row tiles (regression: the bars used to clip to nothing at 1 row).
const oneRow = JSON.stringify({ version: 1, defaults: {}, layout: ['bars', 'area', 'line'].map((variant, i) => ({ id: `reading-${i}`, type: 'reading', variant, cols: 4, rows: 1, options: {} })) })
shot('/?theme=aurora-dark', 'charts-one-row-1440.jpg', { height: 400, before: async (p) => { await p.evaluate((l) => localStorage.setItem('glass.overview.v2', l), oneRow); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2000) } })
await Promise.all([1, 2, 3].map(async () => {
  for (let next = waiting.shift(); next; next = waiting.shift()) await take(...next)
}))
await browser.close()
if (failed.length) {
  console.error(`${failed.length} failed: ${failed.join(', ')}`)
  process.exitCode = 1
}
