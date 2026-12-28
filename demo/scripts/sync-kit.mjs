// Copies ../kit into src/glass, the same way scripts/add-to-project.sh installs it in any project.
// src/glass is gitignored here: kit/ is the source of truth.
import { cpSync, existsSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const from = resolve(here, '../../kit')
const to = resolve(here, '../src/glass')
if (!existsSync(from)) throw new Error(`kit not found at ${from}`)
rmSync(to, { recursive: true, force: true })
cpSync(from, to, { recursive: true, filter: (src) => !src.endsWith('.test.ts') })
console.log(`synced kit -> ${join('src', 'glass')}`)
