// Installs the kit into brand new apps, the way a person would, and builds them.
//   node scripts/test-install.mjs [next|vite|backgrounds ...]   (default: all three, one after another)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = resolve(fileURLToPath(import.meta.url), '../../bin/glass-kit.mjs')
const run = (cwd, command, ...args) => execFileSync(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', env: { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1' } })
const vite = (dir) => {
  run(dir, 'npm', 'create', '-y', 'vite@9', 'app', '--', '--template', 'react-ts', '--no-interactive')
  run(join(dir, 'app'), 'npm', 'install', '--no-audit', '--no-fund')
}

const CASES = {
  next(dir, app) {
    run(dir, 'npx', '-y', 'create-next-app@16.5.3', 'app', '--ts', '--tailwind', '--app', '--src-dir', '--eslint', '--no-react-compiler', '--import-alias', '@/*', '--use-npm', '--yes')
    run(app, 'node', cli, 'init')
    run(app, 'npm', 'run', 'build')
  },
  vite(dir, app) {
    vite(dir)
    run(app, 'node', cli, 'init', '--with-globe')
    writeFileSync(join(app, 'src/App.tsx'), "export { default } from './GlassExample'\n")
    run(app, 'npm', 'run', 'build')
    // An update keeps a file that was edited here.
    const edited = join(app, 'src/glass/lib/cn.ts')
    writeFileSync(edited, `${readFileSync(edited, 'utf8')}// mine\n`)
    run(app, 'node', cli, 'update')
    if (!readFileSync(edited, 'utf8').endsWith('// mine\n')) throw new Error('update overwrote an edited file')
  },
  backgrounds(dir, app) {
    vite(dir)
    run(app, 'node', cli, 'add', 'backgrounds')
    writeFileSync(join(app, 'src/App.tsx'), "import LiveBackground from './glass/components/background/scenes/LiveBackground'\n\nexport default function App() {\n  return <LiveBackground scene=\"waves\" colors={['#a3e635']} />\n}\n")
    run(app, 'npm', 'run', 'build')
  },
}

const wanted = process.argv.slice(2)
for (const name of wanted.length ? wanted : Object.keys(CASES)) {
  if (!CASES[name]) throw new Error(`Unknown case ${name}. Choose from ${Object.keys(CASES).join(', ')}`)
  const dir = mkdtempSync(join(tmpdir(), `glass-kit-${name}-`))
  const start = Date.now()
  try {
    CASES[name](dir, join(dir, 'app'))
    console.log(`${name}: installs and builds (${Math.round((Date.now() - start) / 1000)}s)`)
  } catch (error) {
    console.error(`${name}: FAILED\n${error.stdout ?? ''}\n${error.stderr ?? error.message}`)
    process.exitCode = 1
  } finally {
    if (process.env.KEEP) console.log(dir)
    else rmSync(dir, { recursive: true, force: true })
  }
}
