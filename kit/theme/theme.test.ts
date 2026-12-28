import { describe, expect, it } from 'vitest'
import { lightness } from './color'
import { checkContrast, glassSurface, nudgeForContrast, BODY_MIN } from './contrast'
import { themeToVars } from './css'
import { separation } from './palette'
import { DERIVED_FROM, deriveTokens, resolveTokens } from './derive'
import { decodeTheme, encodeTheme, normalizeTheme } from './normalize'
import { TEMPLATES, flipTemplate, templateVariant, themeFromTemplate } from './templates'
import { contrast, parseHex } from './color'

const all = TEMPLATES.flatMap((t) => [themeFromTemplate(t), themeFromTemplate(flipTemplate(t))])

describe('templates', () => {
  it('ships thirteen templates, each with a pair in the other mode', () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual(['aurora', 'prism', 'noir', 'sunset', 'ocean', 'matcha', 'candy', 'forest', 'neon', 'lavender', 'paper', 'contrast', 'mono'])
    for (const t of TEMPLATES) {
      const other = templateVariant(t.id, t.mode === 'dark' ? 'light' : 'dark')!
      expect(other.mode).not.toBe(t.mode)
      if (!t.pair?.glass) expect(other.glass[0]).toBe(other.mode === 'light' ? 0.58 : 0.09)
    }
  })

  it.each(all.map((t) => [`${t.templateId}-${t.mode}`, t] as const))('%s passes the contrast guard', (_id, theme) => {
    const report = checkContrast(theme)
    expect(report.body).toBeGreaterThanOrEqual(BODY_MIN)
    expect(report.ok).toBe(true)
  })

  // Next to each other in the order charts use them: apart in full color and with red-green color blindness.
  it.each(all.map((t) => [`${t.templateId}-${t.mode}`, t] as const))('%s chart colors are easy to tell apart', (_id, theme) => {
    const c = theme.tokens.chart
    const used = [c[0], c[1], c[2], c[5], c[3], c[4]]
    // Mono has only grays to work with.
    for (let i = 1; i < used.length; i++) expect(separation(used[i - 1], used[i])).toBeGreaterThanOrEqual(theme.templateId === 'mono' ? 0.5 : 1)
    expect(new Set(c).size).toBe(6)
  })
})

describe('derived tokens', () => {
  it('follow their base unless unlinked', () => {
    const theme = themeFromTemplate(TEMPLATES[0])
    const recolored = resolveTokens({ ...theme.tokens, accentPrimary: '#ff0000' }, 'dark', [])
    expect(recolored.focusRing).toBe('#ff0000')
    const pinned = resolveTokens({ ...theme.tokens, accentPrimary: '#ff0000', focusRing: '#00ff00' }, 'dark', ['focusRing'])
    expect(pinned.focusRing).toBe('#00ff00')
    expect(Object.keys(deriveTokens(theme.tokens, 'dark')).sort()).toEqual(Object.keys(DERIVED_FROM).sort())
  })
})

describe('contrast fix', () => {
  it('nudges text until it passes', () => {
    const theme = themeFromTemplate(TEMPLATES[1])
    const surface = glassSurface(theme)
    const fixed = nudgeForContrast('#b0a8d0', surface, BODY_MIN)
    expect(contrast(parseHex(fixed), surface)).toBeGreaterThanOrEqual(BODY_MIN)
  })
})

describe('normalize and share', () => {
  it('round-trips a theme through a share string', () => {
    const theme = { ...themeFromTemplate(TEMPLATES[2]), name: 'Mine' }
    expect(decodeTheme(encodeTheme(theme))).toEqual(normalizeTheme(theme))
  })

  it('falls back on garbage', () => {
    expect(decodeTheme('not a theme')).toBeNull()
    const theme = normalizeTheme({ templateId: 'prism', glass: { opacity: 9, blur: -3 }, tokens: { text: 'red; background:url(x)' } })
    expect(theme.glass.opacity).toBe(0.9)
    expect(theme.glass.blur).toBe(0)
    expect(theme.tokens.text).toBe('#140f35')
  })

  it('emits every documented variable', () => {
    const vars = themeToVars(themeFromTemplate(TEMPLATES[0]))
    for (const v of ['--bg', '--text', '--text-muted', '--surface-tint', '--glass-alpha', '--glass-blur', '--glass-saturate', '--border', '--track', '--accent-1', '--accent-2', '--accent-3', '--chart-1', '--chart-6', '--positive', '--negative', '--warning', '--radius', '--gap', '--pad', '--ease', '--dur']) {
      expect(vars[v], v).toBeTruthy()
    }
    expect(themeToVars(themeFromTemplate(TEMPLATES[0]), true)['--dur']).toBe('0s')
  })
})
