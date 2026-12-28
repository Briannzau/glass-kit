#!/usr/bin/env node
// Puts Glass Kit into a project. Plain Node, no dependencies.
//   glass-kit init [project]             the whole kit, wired into Next (App Router) or Vite
//   glass-kit add backgrounds [project]  only the 3D backgrounds (needs nothing but React)
//   glass-kit update [project]           newer kit files, keeping the ones you edited
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = join(root, 'kit')
const VERSION = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const RECORD = 'glass-kit.json'

const PEERS = ['motion', '@number-flow/react', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-tabs', '@radix-ui/react-tooltip']
const EXTRAS = {
  globe: { packages: ['cobe'], files: (f) => f.startsWith('widgets/examples/globe/') },
  mesh: { packages: ['@paper-design/shaders-react@0.0.80'], files: (f) => /^components\/background\/(mesh|MeshBackground)\.tsx$/.test(f) },
}
const PARTS = { backgrounds: 'components/background/scenes/LiveBackground.tsx' }

const HELP = `glass-kit ${VERSION}

  glass-kit init [project]             Add the whole kit and wire it in (Next App Router or Vite)
  glass-kit add backgrounds [project]  Add only the 3D backgrounds (needs nothing but React)
  glass-kit update [project]           Get newer kit files. Files you edited are left alone

  --dest <folder>   Where the kit goes (default src/glass, or glass without a src folder)
  --with-globe      Also the globe widget (adds cobe)
  --with-mesh       Also the mesh background (adds @paper-design/shaders-react)
  --no-install      Don't install packages, print the command
  --no-wire         Copy files only, don't touch your layout or CSS
  --force           Replace an existing copy, your edits included`

const fail = (message) => {
  console.error(`glass-kit: ${message}`)
  process.exit(1)
}
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16)
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null)
const write = (path, text) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

function parse(argv) {
  const flags = { extras: [], install: true, wire: true, force: false, dest: null }
  const words = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dest') {
      flags.dest = argv[++i]
      if (!flags.dest) fail('--dest needs a folder')
    } else if (a === '--no-install') flags.install = false
    else if (a === '--no-wire') flags.wire = false
    else if (a === '--force') flags.force = true
    else if (a === '--help' || a === '-h') flags.help = true
    else if (a.startsWith('--with-') && EXTRAS[a.slice(7)]) flags.extras.push(a.slice(7))
    else if (a.startsWith('-')) fail(`unknown option ${a}\n\n${HELP}`)
    else words.push(a)
  }
  return { flags, words }
}

const kitFiles = () => readdirSync(KIT, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && !e.name.endsWith('.test.ts'))
  .map((e) => relative(KIT, join(e.parentPath ?? e.path, e.name)).split(sep).join('/'))
  .sort()

// One file and everything it imports from the kit.
function closure(entry, seen = new Set()) {
  if (seen.has(entry)) return seen
  seen.add(entry)
  for (const [, from] of readFileSync(join(KIT, entry), 'utf8').matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
    const base = posix.join(posix.dirname(entry), from)
    const file = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`, base].find((f) => existsSync(join(KIT, f)) && /\.\w+$/.test(f))
    if (file) closure(file, seen)
  }
  return seen
}

function select({ part, extras }) {
  if (part) return [...closure(PARTS[part])].sort()
  return kitFiles().filter((f) => Object.entries(EXTRAS).every(([name, extra]) => extras.includes(name) || !extra.files(f)))
}

const record = (out, { part, extras }, files) =>
  write(join(out, RECORD), `${JSON.stringify({ version: VERSION, part: part ?? null, extras, files }, null, 2)}\n`)

function copy(out, options) {
  const files = {}
  for (const f of select(options)) {
    const text = readFileSync(join(KIT, f), 'utf8')
    write(join(out, f), text)
    files[f] = hash(text)
  }
  record(out, options, files)
  return Object.keys(files).length
}

function project(path = '.') {
  const dir = resolve(path)
  const pkg = read(join(dir, 'package.json'))
  if (!pkg) fail(`no package.json in ${dir}. Run this in your app's folder, or pass its path.`)
  const { dependencies = {}, devDependencies = {} } = JSON.parse(pkg)
  const deps = { ...dependencies, ...devDependencies }
  const src = existsSync(join(dir, 'src'))
  const appDir = ['src/app', 'app'].map((d) => join(dir, d)).find((d) => existsSync(join(d, 'layout.tsx')))
  const kind = deps.next && appDir ? 'next' : deps.vite ? 'vite' : null
  return { dir, deps, src, appDir, kind }
}

function install({ dir, deps }, packages, { install: allowed }) {
  const missing = packages.filter((p) => !deps[p.replace(/(?<=.)@.*$/, '')])
  if (!missing.length) return null
  const tool = existsSync(join(dir, 'pnpm-lock.yaml')) ? 'pnpm' : existsSync(join(dir, 'yarn.lock')) ? 'yarn' : existsSync(join(dir, 'bun.lock')) || existsSync(join(dir, 'bun.lockb')) ? 'bun' : 'npm'
  const args = [tool === 'npm' ? 'install' : 'add', ...missing]
  const command = `${tool} ${args.join(' ')}`
  if (!allowed) return command
  console.log(`\nInstalling: ${command}`)
  // Windows ships these tools as .cmd files, which need a shell. The arguments are the fixed names above.
  const done = spawnSync(tool, args, { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' })
  return done.status === 0 ? null : command
}

const importPath = (fromDir, to) => {
  const path = relative(fromDir, to).split(sep).join('/')
  return path.startsWith('.') ? path : `./${path}`
}

function wireCss(file, out, notes) {
  const css = read(file) ?? ''
  const line = `@import "${importPath(dirname(file), join(out, 'styles/glass.css'))}";`
  if (css.includes('styles/glass.css')) return
  const tailwind = /@import\s+["']tailwindcss["'][^;]*;/
  if (!tailwind.test(css)) {
    notes.push(`Tailwind 4 isn't set up in ${relative(process.cwd(), file)}. Set it up (tailwindcss.com/docs/installation), then add under its import:  ${line}`)
    return
  }
  // Starter templates paint their own page colors and center the page, which would fight the theme.
  const starter = /--foreground:\s*#171717|place-items:\s*center|#root\s*\{/.test(css)
  if (starter) {
    write(`${file}.before-glass-kit`, css)
    notes.push(`Replaced the starter styles in ${relative(process.cwd(), file)}. The old file is next to it, ending in .before-glass-kit; delete it when you're happy.`)
  }
  write(file, starter ? `${css.match(tailwind)[0]}\n${line}\n` : css.replace(tailwind, (m) => `${m}\n${line}`))
}

const PROVIDERS = (glass) => `'use client'

import Backdrop from '${glass}/components/background/Backdrop'
import Refraction from '${glass}/components/theme/Refraction'
import ThemeProvider from '${glass}/components/theme/ThemeProvider'

export default function GlassProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <Refraction />
      <Backdrop />
      <div className="relative z-10 min-h-dvh">{children}</div>
    </ThemeProvider>
  )
}
`

// Something to look at right away, and a page to copy from.
const EXAMPLE = (glass) => `'use client'

import Appearance from '${glass}/components/theme/Appearance'
import { StudioPreview } from '${glass}/components/theme/StudioPreview'
import { PageHeader } from '${glass}/viz/patterns'
import { nowPlayingWidget } from '${glass}/widgets/examples/everyday/NowPlaying'
import { ringsWidget } from '${glass}/widgets/examples/everyday/Rings'
import { weatherWidget } from '${glass}/widgets/examples/everyday/Weather'
import { sampleData } from '${glass}/widgets/examples/sample-data'
import { instance } from '${glass}/widgets/layout'
import { createWidgetRegistry } from '${glass}/widgets/registry'
import WidgetGrid from '${glass}/widgets/WidgetGrid'

// Swap \`data\` for \`useData\`, any hook that returns undefined while it loads.
const sample = sampleData()
const registry = createWidgetRegistry()
registry.register(nowPlayingWidget({ id: 'music', title: 'Now playing', data: sample.nowPlaying }))
registry.register(weatherWidget({ id: 'weather', title: 'Weather', data: sample.weather }))
registry.register(ringsWidget({ id: 'rings', title: 'Activity', data: sample.rings }))

const LAYOUT = [instance('music', 'music', 'cover', 5, 2), instance('weather', 'weather', 'today', 4, 2), instance('rings', 'rings', 'rings', 3, 2)]

export default function GlassExample() {
  return (
    <main className="mx-auto max-w-[1440px] space-y-[var(--gap)] p-4 md:p-6">
      <WidgetGrid registry={registry} defaultLayout={LAYOUT} storageKey="glass-example" label="Example" header={(tools) => <PageHeader title="Glass Kit is in" subtitle="Rearrange the tiles, then pick a look below." actions={tools} />} />
      <Appearance preview={<StudioPreview />} />
    </main>
  )
}
`

function wireNext({ appDir }, out, notes) {
  const glass = importPath(appDir, out)
  const providers = join(appDir, 'glass-providers.tsx')
  if (!existsSync(providers)) write(providers, PROVIDERS(glass))
  const example = join(appDir, 'glass-example/page.tsx')
  if (!existsSync(example)) write(example, EXAMPLE(importPath(dirname(example), out)))
  notes.push('Start your app and open /glass-example. Copy from that page, then delete it.')
  const layoutFile = join(appDir, 'layout.tsx')
  const layout = readFileSync(layoutFile, 'utf8')
  const css = layout.match(/import\s+['"](\.[^'"]+\.css)['"]/)
  if (css) wireCss(resolve(appDir, css[1]), out, notes)
  else notes.push(`Import a CSS file with Tailwind and "${glass}/styles/glass.css" in your layout.`)
  if (layout.includes('glassBootScript')) return
  const html = /<html([^>]*)>/
  const spots = [...layout.matchAll(/\{\s*children\s*\}(?!\s*:)/g)].filter((m) => !/[:(,]\s*$/.test(layout.slice(0, m.index)))
  if (!html.test(layout) || spots.length !== 1 || /<head[\s>]/.test(layout)) {
    notes.push(`Your layout is custom, so it's untouched. Follow "Next.js" in INSTALL.md: put <script dangerouslySetInnerHTML={{ __html: glassBootScript() }} /> in <head>, spread {...glassHtmlAttrs()} on <html suppressHydrationWarning>, and wrap {children} in <GlassProviders>.`)
    return
  }
  const at = spots[0].index
  let next = `${layout.slice(0, at)}<GlassProviders>{children}</GlassProviders>${layout.slice(at + spots[0][0].length)}`
  next = next.replace(html, (_, attrs) => `<html${attrs}${attrs.includes('suppressHydrationWarning') ? '' : ' suppressHydrationWarning'} {...glassHtmlAttrs()}>\n      <head>\n        {/* Paints the saved theme before the page shows, so there is no flash. */}\n        <script dangerouslySetInnerHTML={{ __html: glassBootScript() }} />\n      </head>`)
  // After the last import, so a leading directive or comment stays on top.
  const last = [...next.matchAll(/^import[\s\S]*?from\s+['"][^'"]+['"];?[^\n]*$|^import\s+['"][^'"]+['"];?[^\n]*$/gm)].at(-1)
  const end = last ? last.index + last[0].length : 0
  next = `${next.slice(0, end)}\nimport { glassBootScript, glassHtmlAttrs } from '${glass}/boot'\nimport GlassProviders from './glass-providers'${next.slice(end)}`
  write(layoutFile, next)
}

function wireVite({ dir, deps }, out, notes) {
  const entry = ['src/main.tsx', 'main.tsx'].map((f) => join(dir, f)).find(existsSync)
  if (!entry) return void notes.push('No src/main.tsx found. Follow "Vite" in INSTALL.md to add the provider.')
  if (!deps['@tailwindcss/vite']) {
    const config = ['vite.config.ts', 'vite.config.js', 'vite.config.mts'].map((f) => join(dir, f)).find(existsSync)
    const text = config && readFileSync(config, 'utf8')
    if (text && /plugins:\s*\[/.test(text)) write(config, `import tailwindcss from '@tailwindcss/vite'\n${text.replace(/plugins:\s*\[/, (m) => `${m}tailwindcss(), `)}`)
    else notes.push('Add tailwindcss() from @tailwindcss/vite to the plugins in your Vite config.')
  }
  const here = dirname(entry)
  const main = readFileSync(entry, 'utf8')
  const css = main.match(/import\s+['"](\.[^'"]+\.css)['"]/)
  if (css) {
    const file = resolve(here, css[1])
    const text = read(file) ?? ''
    if (!text.includes('tailwindcss')) write(file, `@import "tailwindcss";\n${text}`)
    wireCss(file, out, notes)
  } else notes.push(`Import a CSS file with Tailwind and "${importPath(here, out)}/styles/glass.css" in ${relative(dir, entry)}.`)
  const providers = join(here, 'glass-providers.tsx')
  if (!existsSync(providers)) write(providers, PROVIDERS(importPath(here, out)))
  const example = join(here, 'GlassExample.tsx')
  if (!existsSync(example)) write(example, EXAMPLE(importPath(here, out)))
  notes.push('Show <GlassExample /> from ./GlassExample in your App to see it working. Copy from that file, then delete it.')
  if (main.includes('GlassProviders')) return
  if (!/<App\s*\/>/.test(main)) return void notes.push(`Wrap your app in <GlassProviders> in ${relative(dir, entry)}.`)
  write(entry, `import GlassProviders from './glass-providers'\n${main.replace(/<App\s*\/>/, '<GlassProviders><App /></GlassProviders>')}`)
}

function add(path, flags, part) {
  const app = project(path)
  if (!app.deps.react) fail(`${app.dir} doesn't use React.`)
  const out = resolve(app.dir, flags.dest ?? (app.src ? 'src/glass' : 'glass'))
  // Never write, or with --force delete, outside the project or over the project itself.
  const inside = relative(app.dir, out)
  if (!inside || inside.startsWith('..') || resolve(inside) === inside) fail('--dest must be a folder inside the project')
  if (existsSync(out)) {
    if (!flags.force) fail(`${inside} already exists. Use "glass-kit update" to refresh it, or --force to replace it and lose your edits.`)
    if (!existsSync(join(out, RECORD)) && !existsSync(join(out, 'VERSION.txt'))) fail(`${inside} doesn't look like a copy of the kit, so it won't be replaced. Pick another folder with --dest.`)
    rmSync(out, { recursive: true })
  }
  const options = { part, extras: flags.extras }
  const count = copy(out, options)
  console.log(`Copied ${count} files into ${inside} (Glass Kit ${VERSION}).`)
  const notes = []
  const packages = part ? [] : [...PEERS, ...flags.extras.flatMap((e) => EXTRAS[e].packages)]
  if (!part && app.kind === 'vite') packages.push('tailwindcss', '@tailwindcss/vite')
  if (!part && flags.wire) {
    if (app.kind === 'next') wireNext(app, out, notes)
    else if (app.kind === 'vite') wireVite(app, out, notes)
    else notes.push("This isn't a Next App Router or Vite app, so nothing was wired in. See INSTALL.md for the five steps.")
  }
  const command = install(app, packages, flags)
  if (command) notes.push(`Install the packages it needs:  ${command}`)
  if (part) notes.push(`Use it:  import LiveBackground from '…/${inside.split(sep).at(-1)}/${PARTS[part].replace('.tsx', '')}'\n    <div style={{ position: 'relative', height: 480 }}><LiveBackground scene="waves" colors={['#a3e635']} /></div>`)
  else notes.push('Read DESIGN.md before building screens. It has the rules that keep the look together.')
  console.log(`\nNext:\n${notes.map((n) => `  - ${n}`).join('\n')}`)
}

function update(path, flags) {
  const { dir, src } = project(path)
  const out = resolve(dir, flags.dest ?? (src ? 'src/glass' : 'glass'))
  const saved = read(join(out, RECORD))
  if (!saved) fail(`no ${RECORD} in ${relative(dir, out) || '.'}. It was copied before updates were tracked: commit your work, then run "glass-kit init --force" and re-apply your edits.`)
  const { files: before, part, extras, version } = JSON.parse(saved)
  const options = { part, extras }
  const files = {}
  const changed = []
  const kept = []
  for (const f of select(options)) {
    const fresh = readFileSync(join(KIT, f), 'utf8')
    const mine = read(join(out, f))
    const next = hash(fresh)
    // Edited here and changed upstream: yours stays, the new one goes beside it to compare.
    if (mine !== null && hash(mine) !== before[f] && hash(mine) !== next) {
      if (next !== before[f]) {
        write(join(out, `${f}.new`), fresh)
        kept.push(f)
      }
      files[f] = before[f] ?? next
      continue
    }
    if (mine !== fresh) {
      write(join(out, f), fresh)
      changed.push(f)
    }
    files[f] = next
  }
  // Files the kit no longer has go away, unless they were edited.
  for (const f of Object.keys(before)) {
    if (f in files || f.split('/').includes('..')) continue
    const mine = read(join(out, f))
    if (mine === null) continue
    if (hash(mine) === before[f]) {
      rmSync(join(out, f))
      changed.push(`${f} (removed)`)
    } else kept.push(`${f} (no longer in the kit)`)
  }
  record(out, options, files)
  console.log(`Glass Kit ${version} to ${VERSION}: ${changed.length} files updated.`)
  if (kept.length) console.log(`\nYou edited these, so they stayed as they are. Where the kit changed too, its version is beside yours, ending in .new:\n${kept.map((f) => `  - ${f}`).join('\n')}`)
}

const { flags, words } = parse(process.argv.slice(2))
const [command, ...rest] = words
if (flags.help || !command) console.log(HELP)
else if (command === 'init') add(rest[0], flags)
else if (command === 'update') update(rest[0], flags)
else if (command === 'add') PARTS[rest[0]] ? add(rest[1], flags, rest[0]) : fail(`add what? Choose from: ${Object.keys(PARTS).join(', ')}`)
else fail(`unknown command ${command}\n\n${HELP}`)
