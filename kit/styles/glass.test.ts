// Liquid glass: live blur, a smoky base, sheen, edge highlights and depth, three layers at most.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { glassBase, panelStyleOf, themeAttrs, themeToVars } from '../theme/css'
import { checkContrast, glassOver } from '../theme/contrast'
import { listTemplates, templateVariant, themeFromTemplate } from '../theme/templates'

const css = readFileSync(join(__dirname, 'glass.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }))
const rule = (pick: (sel: string) => boolean) => rules.filter((r) => pick(r.sel)).map((r) => r.body).join('\n')

describe('liquid glass', () => {
  it('panels blur live, dimmed, with sheen, highlights and depth', () => {
    const panel = rule((s) => /^\.glass,\s*\.panel$/.test(s))
    expect(panel).toMatch(/backdrop-filter:\s*blur\(var\(--glass-blur-live\)\) saturate\(var\(--glass-sat\)\) brightness\(var\(--glass-dim\)\)/)
    expect(panel).toMatch(/--glass-sheen-a/)
    expect(panel).toMatch(/box-shadow:\s*var\(--glass-highlights\), var\(--glass-depth\)/)
  })
  it('glass inside glass never blurs again', () => {
    expect(rule((s) => s.startsWith(':is(.glass, .panel, .glass-sheet) :is(.glass, .panel)'))).toMatch(/backdrop-filter:\s*none/)
  })
  it('has the raised and float layers', () => {
    expect(rule((s) => s === '.glass-raised')).toMatch(/--glass-raised/)
    expect(rule((s) => s === '.glass-sheet')).toMatch(/--glass-float/)
  })
  it('flat and background off drop the blur', () => {
    expect(rule((s) => s.includes("[data-panel='flat']") && s.includes("[data-bg='off']"))).toMatch(/--glass-blur-live:\s*0px/)
  })
})

describe('glass tokens', () => {
  it('dark base is a step lighter than the ground; light base is white', () => {
    const noir = themeFromTemplate(templateVariant('noir', 'dark')!)
    expect(glassBase(noir)).toMatch(/^#2[0-9a-f]{5}$/)
    expect(glassBase(themeFromTemplate(templateVariant('noir', 'light')!))).toBe('#ffffff')
    expect(themeToVars(noir)['--glass-base']).toBe(glassBase(noir))
  })
  it('html carries the panel style and background strength', () => {
    const t = themeFromTemplate(templateVariant('aurora', 'dark')!)
    expect(themeAttrs(t)['data-panel']).toBe('glass')
    expect(themeAttrs(t)['data-bg']).toBe('default')
    expect(panelStyleOf({ ...t.glass, blur: 0 })).toBe('flat')
    expect(panelStyleOf({ ...t.glass, blur: 36 })).toBe('frosted')
  })
  it('the contrast guard uses the same base strength as the CSS', () => {
    expect(css).toMatch(/--glass-solid:\s*color-mix\(in srgb, var\(--glass-base\) min\(100%, calc\(var\(--glass-alpha\) \* 200% \+ 10%\)\), transparent\)/)
    // Black ground, white-mixed base: 28% of the base at the default opacity, then the cool fill.
    const [r] = glassOver('#000000', 0.09, 'dark')
    expect(r).toBeCloseTo(255 * 0.14 * 0.28 * 0.95 + 226 * 0.05, 0)
  })
  it('body text passes 4.5:1 on the new glass in every template and mode', () => {
    for (const tpl of listTemplates()) for (const mode of ['dark', 'light'] as const) {
      const report = checkContrast(themeFromTemplate(templateVariant(tpl.id, mode)!))
      expect(report.body, `${tpl.id} ${mode}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
