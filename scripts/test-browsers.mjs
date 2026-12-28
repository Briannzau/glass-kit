// Opens the demo in Chromium, Firefox and WebKit (Safari's engine) and checks that every page and
// background really draws. Needs the built demo running (npm run build && npm start --workspace demo)
// and the browsers: npx playwright-core install firefox webkit chromium
//   node scripts/test-browsers.mjs [firefox webkit ...]
import { mkdirSync } from 'node:fs'
import * as playwright from 'playwright-core'

const base = process.env.BASE_URL || 'http://localhost:3200'
const engines = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit']
const SCENES = ['waves', 'silk', 'liquid', 'fluted', 'horizon', 'aurora', 'strands', 'spiral', 'tide']
const out = process.env.OUT || 'test-results/browsers'
mkdirSync(out, { recursive: true })

const problems = []
async function check(engine) {
  const options = { executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH || undefined : undefined }
  if (engine === 'chromium') options.args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  // Headless Firefox turns WebGL off when it sees no graphics card.
  if (engine === 'firefox') options.firefoxUserPrefs = { 'webgl.force-enabled': true, 'webgl.disabled': false }
  const browser = await playwright[engine].launch(options)
  const fail = (what) => { problems.push(`${engine}: ${what}`); console.error(`FAIL ${engine}: ${what}`) }

  async function open(path, viewport, look) {
    const page = await browser.newPage({ viewport })
    page.on('pageerror', (e) => fail(`${path} threw: ${e.message}`))
    // Browsers without a GPU warn about slow WebGL; only real errors count.
    page.on('console', (m) => { if (m.type() === 'error' && !/webgl|GPU/i.test(m.text())) fail(`${path} logged: ${m.text().slice(0, 200)}`) })
    try {
      await page.goto(base + path, { waitUntil: 'load', timeout: 60000 })
      await page.waitForTimeout(1500)
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      if (wide > 1) fail(`${path} scrolls sideways by ${wide}px at ${viewport.width}`)
      await look?.(page, path)
    } catch (e) {
      fail(`${path}: ${e.message.split('\n')[0]}`)
    } finally {
      await page.close()
    }
  }

  const desktop = { width: 1280, height: 800 }
  const phone = { width: 390, height: 844 }
  for (const path of ['/', '/dashboards', '/components', '/appearance']) {
    await open(`${path}?motion=off&bg=static`, desktop, (page) => page.screenshot({ path: `${out}/${engine}-page${path.replace('/', '-')}.jpg`, type: 'jpeg', quality: 80 }))
    await open(`${path}?motion=off&bg=static`, phone)
  }

  const probe = await browser.newPage()
  const webgl = await probe.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  await probe.close()
  console.log(`${engine} ${browser.version()}, WebGL2 ${webgl ? 'yes' : 'no (scenes fall back to the still glow)'}`)
  if (!webgl && process.env.CI) fail('no WebGL2, so the 3D scenes were not checked')

  if (webgl) {
    for (const mode of ['dark', 'light']) {
      for (const scene of SCENES) {
        await open(`/?theme=aurora-${mode}&bg=${scene}&motion=off`, desktop, async (page, path) => {
          // Hide the page so only the background is left, then make sure it isn't one flat color.
          await page.addStyleTag({ content: '.relative.z-10.min-h-dvh{visibility:hidden!important}' })
          const canvas = await page.waitForSelector('[data-scene] canvas', { state: 'attached', timeout: 20000 })
          await page.waitForTimeout(500)
          const shot = await page.screenshot({ path: `${out}/${engine}-${scene}-${mode}.png` })
          const spread = await page.evaluate(async (src) => {
            const img = new Image()
            img.src = src
            await img.decode()
            const c = document.createElement('canvas')
            c.width = 64; c.height = 40
            const g = c.getContext('2d')
            g.drawImage(img, 0, 0, 64, 40)
            const px = g.getImageData(0, 0, 64, 40).data
            const light = []
            for (let i = 0; i < px.length; i += 4) light.push((px[i] + px[i + 1] + px[i + 2]) / 3)
            return Math.max(...light) - Math.min(...light)
          }, `data:image/png;base64,${shot.toString('base64')}`)
          console.log(`  ${engine} ${scene} ${mode}: contrast ${Math.round(spread)}`)
          if (!canvas || spread < 10) fail(`${path} looks blank (contrast ${Math.round(spread)})`)
        })
      }
    }
  }
  await browser.close()
}

await Promise.all(engines.map(check))
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${problems.join('\n')}`)
  process.exit(1)
}
console.log(`\nAll good in ${engines.join(', ')}.`)
