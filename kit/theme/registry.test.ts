import { afterEach, describe, expect, it } from 'vitest'
import { applyTemplate, backgroundChoice, BACKGROUND_KINDS, isBackgroundAvailable, listBackgrounds, setBackground } from './background'
import { normalizeTheme } from './normalize'
import { getTemplate, listTemplates, registerTemplate, TEMPLATES, templateVariant, themeFromTemplate, unregisterTemplate, type Template } from './templates'
import { registerBackground, unregisterBackground, getBackground } from '../components/background/registry'

const brand: Template = { id: 'acme', name: 'Acme', mode: 'light', background: '#fbfaf7', text: '#1d1a14', accentPrimary: '#d9480f', accentSecondary: '#1971c2', accentTertiary: '#2f9e44', positive: '#2b8a3e', negative: '#c92a2a', warning: '#e67700', glass: [0.6, 24], font: 'geist', numberFont: 'same', backdrop: 'static', radius: 12 }

afterEach(() => {
  unregisterTemplate('acme')
  unregisterBackground('photo')
})

describe('glyph on every template', () => {
  it('can be picked on all 8 templates, in light and dark, and is kept by normalize', () => {
    for (const t of TEMPLATES) {
      for (const mode of ['dark', 'light'] as const) {
        const theme = setBackground(themeFromTemplate(templateVariant(t.id, mode)!), 'glyph')
        expect(theme.motion.background, `${t.id}-${mode}`).toBe('glyph')
        expect(backgroundChoice(theme)).toBe('glyph')
        const saved = normalizeTheme(JSON.parse(JSON.stringify(theme)))
        expect(saved.motion.background, `${t.id}-${mode} after save`).toBe('glyph')
        expect(saved.motion.backgroundPinned).toBe(true)
      }
    }
  })

  it('persists across every template switch, in both modes, starting from any template', () => {
    for (const start of TEMPLATES) {
      let theme = setBackground(themeFromTemplate(start), 'glyph')
      for (const t of TEMPLATES) {
        for (const mode of ['light', 'dark'] as const) {
          theme = applyTemplate(theme, templateVariant(t.id, mode)!)
          expect(theme.motion.background, `${start.id} -> ${t.id}-${mode}`).toBe('glyph')
        }
      }
    }
  })
})

describe('registerTemplate', () => {
  it('adds a brand template next to the eight', () => {
    registerTemplate(brand)
    expect(listTemplates().map((t) => t.id)).toEqual([...TEMPLATES.map((t) => t.id), 'acme'])
    expect(getTemplate('acme')?.name).toBe('Acme')
    const theme = themeFromTemplate(brand)
    expect(theme.layout.radius).toBe(12)
    expect(templateVariant('acme', 'dark')?.mode).toBe('dark')
    // A saved theme on the brand template loads back onto it.
    expect(normalizeTheme(JSON.parse(JSON.stringify(theme))).templateId).toBe('acme')
  })

  it('replaces a template with the same id and can be removed', () => {
    registerTemplate(brand)
    registerTemplate({ ...brand, name: 'Acme 2' })
    expect(listTemplates().filter((t) => t.id === 'acme')).toHaveLength(1)
    expect(getTemplate('acme')?.name).toBe('Acme 2')
    unregisterTemplate('acme')
    expect(getTemplate('acme')).toBeNull()
  })

  it('can override a built-in in place', () => {
    registerTemplate({ ...TEMPLATES[0], name: 'Aurora (ours)' })
    expect(listTemplates()[0].name).toBe('Aurora (ours)')
    expect(listTemplates()).toHaveLength(TEMPLATES.length)
    unregisterTemplate(TEMPLATES[0].id)
    expect(listTemplates()[0].name).toBe('Aurora')
  })
})

describe('registerBackground', () => {
  const Photo = () => null

  it('makes a project background available to the picker and to saved themes', () => {
    registerBackground('photo', Photo, { label: 'Photo', hint: 'An image' })
    expect(isBackgroundAvailable('photo')).toBe(true)
    expect(listBackgrounds().find((b) => b.id === 'photo')?.label).toBe('Photo')
    expect(getBackground('photo')).toBe(Photo)
    const theme = setBackground(themeFromTemplate(TEMPLATES[0]), 'photo')
    expect(normalizeTheme(JSON.parse(JSON.stringify(theme))).motion.background).toBe('photo')
    expect(applyTemplate(theme, TEMPLATES[3]).motion.background).toBe('photo')
  })

  it('rejects bad ids and unregisters', () => {
    expect(() => registerBackground('Not OK', Photo)).toThrow()
    registerBackground('photo', Photo)
    unregisterBackground('photo')
    expect(getBackground('photo')).toBeNull()
    expect(isBackgroundAvailable('photo')).toBe(false)
  })

  it('keeps an unknown saved id instead of dropping it, and refuses junk', () => {
    expect(normalizeTheme({ templateId: 'aurora', motion: { background: 'video-loop' } }).motion.background).toBe('video-loop')
    expect(normalizeTheme({ templateId: 'aurora', motion: { background: '<script>' } }).motion.background).toBe('waves')
  })

  it('built-in ids are the six documented kinds and the eight 3D scenes', () => {
    expect([...BACKGROUND_KINDS]).toEqual(['static', 'blobs', 'glyph', 'dots', 'plain', 'mesh-shader', 'waves', 'silk', 'liquid', 'fluted', 'horizon', 'aurora', 'strands', 'spiral', 'tide'])
  })
})
