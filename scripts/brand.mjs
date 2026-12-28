// Draws the kit's own logo files from kit/brand/Monogram.tsx: the demo's tab icon and docs/brand/.
//   node scripts/brand.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const COLORS = ['#e879f9', '#8b5cf6', '#22d3ee']
const { outputFiles } = await build({
  stdin: { contents: "import { createElement } from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Monogram from './kit/brand/Monogram'; export const draw = (props) => renderToStaticMarkup(createElement(Monogram, props))", resolveDir: new URL('..', import.meta.url).pathname, loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
})
const module = { exports: {} }
new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, require)
const svg = module.exports.draw({ size: 64, colors: COLORS, label: 'Glass Kit' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
mkdirSync('docs/brand', { recursive: true })
writeFileSync('docs/brand/glass-kit.svg', svg)
writeFileSync('demo/src/app/icon.svg', svg)
console.log('docs/brand/glass-kit.svg, demo/src/app/icon.svg')
