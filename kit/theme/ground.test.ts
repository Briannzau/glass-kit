import { describe, expect, it } from 'vitest'
import { BACKGROUND_KINDS, setBackground } from './background'
import { contrast, luminance, parseHex } from './color'
import { BODY_MIN, glassOnGround, LARGE_MIN } from './contrast'
import { backdropPaint, GROUND_LUMINANCE } from './ground'
import { TEMPLATES, templateVariant, themeFromTemplate } from './templates'

const light = TEMPLATES.map((t) => themeFromTemplate(templateVariant(t.id, 'light')!))
const dark = TEMPLATES.map((t) => themeFromTemplate(templateVariant(t.id, 'dark')!))

describe('the ground behind the glass', () => {
  it.each(light.map((t) => [t.name, t] as const))('%s light: equally deep, and panels clearly stand out from it', (_name, theme) => {
    const ground = parseHex(backdropPaint(theme).ground)
    expect(luminance(ground)).toBeCloseTo(GROUND_LUMINANCE, 1)
    expect(contrast(glassOnGround(theme, ground), ground)).toBeGreaterThan(4)
  })

  it('light themes glow: every accent is brighter than the ground it lights', () => {
    for (const theme of light) {
      const { ground, accents } = backdropPaint(theme)
      for (const accent of accents) expect(luminance(parseHex(accent)), theme.name).toBeGreaterThan(luminance(parseHex(ground)))
    }
  })

  it('text on a light panel holds with the ground or any glow at full strength behind it', () => {
    for (const base of light) for (const kind of BACKGROUND_KINDS) {
      const theme = setBackground(base, kind)
      const { ground, accents } = backdropPaint(theme)
      for (const behind of [ground, ...accents]) {
        const panel = glassOnGround(theme, parseHex(behind))
        for (const token of ['text', 'positive', 'negative', 'warning'] as const) expect(contrast(parseHex(theme.tokens[token]), panel), `${theme.name} ${token} on ${behind}`).toBeGreaterThanOrEqual(BODY_MIN)
        expect(contrast(parseHex(theme.tokens.textMuted), panel), `${theme.name} muted on ${behind}`).toBeGreaterThanOrEqual(LARGE_MIN)
      }
    }
  })

  it('leaves dark themes exactly as they were', () => {
    for (const theme of dark) expect(backdropPaint(theme)).toEqual({ ground: theme.tokens.background, accents: [theme.tokens.accentPrimary, theme.tokens.accentSecondary, theme.tokens.accentTertiary] })
  })
})
