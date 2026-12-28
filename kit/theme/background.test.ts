import { describe, expect, it } from 'vitest'
import { applyTemplate, backgroundChoice, glyphOpacity, GLYPH_OPACITY, isBackgroundPinned, SCENE_KINDS, sceneGrounds, sceneGuard, setBackground, templateBackground } from './background'
import { blendOver, contrast, parseHex } from './color'
import { BODY_MIN, glassOnGround, glassSurface, LARGE_MIN } from './contrast'
import { normalizeTheme } from './normalize'
import { TEMPLATES, flipTemplate, getTemplate, templateVariant, themeFromTemplate } from './templates'

const aurora = () => themeFromTemplate(getTemplate('aurora')!)

describe('background choice', () => {
  it('follows the template by default', () => {
    for (const t of TEMPLATES) {
      const theme = themeFromTemplate(t)
      expect(backgroundChoice(theme)).toBe('template')
      expect(theme.motion.background).toBe(t.backdrop)
    }
  })

  it('any background works on any template', () => {
    for (const t of TEMPLATES) {
      for (const kind of ['static', 'blobs', 'glyph', 'mesh-shader'] as const) {
        const theme = setBackground(themeFromTemplate(t), kind)
        expect(theme.motion.background).toBe(kind)
        expect(backgroundChoice(theme)).toBe(kind)
      }
    }
  })

  it('a picked background survives every template switch, both modes', () => {
    let theme = setBackground(aurora(), 'glyph')
    for (const t of TEMPLATES) {
      for (const mode of ['dark', 'light'] as const) {
        theme = applyTemplate(theme, templateVariant(t.id, mode)!)
        expect(theme.templateId).toBe(t.id)
        expect(theme.mode).toBe(mode)
        expect(theme.motion.background).toBe('glyph')
      }
    }
  })

  it('"Template default" goes back to following the template', () => {
    let theme = setBackground(setBackground(aurora(), 'glyph'), 'template')
    expect(theme.motion.background).toBe('waves')
    theme = applyTemplate(theme, getTemplate('mono')!)
    expect(theme.motion.background).toBe('glyph')
    theme = applyTemplate(theme, getTemplate('noir')!)
    expect(theme.motion.background).toBe('static')
  })

  it('keeps motion and density across a template switch', () => {
    const prev = { ...aurora(), motion: { ...aurora().motion, preset: 'calm' as const, cursorFollow: false }, layout: { ...aurora().layout, density: 'compact' as const } }
    const next = applyTemplate(prev, getTemplate('ocean')!)
    expect(next.motion.preset).toBe('calm')
    expect(next.motion.cursorFollow).toBe(false)
    expect(next.layout.density).toBe('compact')
  })

  it('loads old saved themes without the new field', () => {
    // Saved before backgroundPinned existed: Aurora with glyph was a user pick, Mono with glyph was not.
    const picked = normalizeTheme({ templateId: 'aurora', mode: 'dark', motion: { preset: 'springy', hoverLift: true, cursorFollow: true, background: 'glyph' } })
    expect(picked.motion.backgroundPinned).toBeUndefined()
    expect(isBackgroundPinned(picked)).toBe(true)
    expect(applyTemplate(picked, getTemplate('candy')!).motion.background).toBe('glyph')

    const shipped = normalizeTheme({ templateId: 'mono', mode: 'dark', motion: { background: 'glyph' } })
    expect(isBackgroundPinned(shipped)).toBe(false)
    expect(applyTemplate(shipped, getTemplate('aurora')!).motion.background).toBe('waves')

    // A theme with no motion at all still loads.
    expect(normalizeTheme({ templateId: 'prism' }).motion.background).toBe('blobs')
  })

  it('round-trips the pinned flag through normalize', () => {
    const theme = setBackground(aurora(), 'mesh-shader')
    expect(normalizeTheme(JSON.parse(JSON.stringify(theme))).motion.backgroundPinned).toBe(true)
  })

  it('custom themes default to blobs', () => {
    expect(templateBackground(null)).toBe('blobs')
  })
})

describe('semantic colors in light mode', () => {
  it('gains, losses and warnings read as body text on glass in every template and mode', () => {
    for (const t of TEMPLATES) {
      for (const mode of ['dark', 'light'] as const) {
        const theme = themeFromTemplate(templateVariant(t.id, mode)!)
        const surface = glassSurface(theme)
        for (const k of ['positive', 'negative', 'warning'] as const) expect(contrast(parseHex(theme.tokens[k]), surface), `${t.id}-${mode} ${k}`).toBeGreaterThanOrEqual(BODY_MIN)
      }
    }
  })

  it('upgrades raw template values in old saved themes, keeps user picks', () => {
    const variant = templateVariant('mono', 'light')!
    const old = normalizeTheme({ templateId: 'mono', mode: 'light', tokens: { positive: variant.positive, negative: '#123456' } })
    expect(old.tokens.positive).toBe(themeFromTemplate(variant).tokens.positive)
    expect(old.tokens.negative).toBe('#123456')
  })
})

describe('glyph opacity', () => {
  const all = TEMPLATES.flatMap((t) => [themeFromTemplate(t), themeFromTemplate(flipTemplate(t))])
  it.each(all.map((t) => [`${t.templateId}-${t.mode}`, t] as const))('%s stays inside the mode range', (_id, theme) => {
    const o = glyphOpacity(theme)
    expect(o).toBeGreaterThanOrEqual(GLYPH_OPACITY[theme.mode].min)
    expect(o).toBeLessThanOrEqual(GLYPH_OPACITY[theme.mode].max)
  })

  it('is stronger in light mode than before (0.35) for the shipped light templates', () => {
    for (const t of TEMPLATES) expect(glyphOpacity(themeFromTemplate(templateVariant(t.id, 'light')!))).toBeGreaterThan(0.35)
  })

  it('backs off when text contrast is already tight', () => {
    const base = themeFromTemplate(templateVariant('prism', 'light')!)
    const thin = { ...base, glass: { ...base.glass, opacity: 0 }, tokens: { ...base.tokens, text: '#6a6a80' } }
    expect(glyphOpacity(thin)).toBeLessThan(glyphOpacity(base))
  })
})

describe('3D scene contrast guard', () => {
  const variants = TEMPLATES.flatMap((t) => (['dark', 'light'] as const).map((mode) => themeFromTemplate(templateVariant(t.id, mode)!)))

  it.each(SCENE_KINDS)('%s keeps text on a panel readable on every template, mode and strength', (scene) => {
    for (const base of variants) {
      for (const backgroundLevel of ['subtle', 'default', 'vivid'] as const) {
        const theme = setBackground({ ...base, motion: { ...base.motion, backgroundLevel } }, scene)
        const { opacity, dim } = sceneGuard(theme)
        for (const ground of sceneGrounds(theme, opacity)) {
          const panel = glassOnGround(theme, ground, dim)
          const where = `${theme.templateId} ${theme.mode} ${backgroundLevel} on ${ground}`
          expect(contrast(parseHex(theme.tokens.text), panel), where).toBeGreaterThanOrEqual(BODY_MIN)
          expect(contrast(parseHex(theme.tokens.textMuted), panel), where).toBeGreaterThanOrEqual(LARGE_MIN)
        }
      }
    }
  })

  it('leaves the glass alone for every other background', () => {
    for (const base of variants) expect(sceneGuard(setBackground(base, 'blobs'))).toEqual({ opacity: 1, dim: 1 })
  })
})
