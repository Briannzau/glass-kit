import { describe, expect, it } from 'vitest'
import { addWidget, instance, moveWidget, normalizeWidgetPrefs, removeWidget, resizeWidget, updateWidget, MAX_WIDGETS, type WidgetPrefs } from './layout'
import { createWidgetRegistry, validateWidget, type WidgetDefinition } from './registry'
import { EXAMPLE_LAYOUT, registerExamples } from './examples'

const Noop = () => null
const def = (id: string, extra: Partial<WidgetDefinition> = {}): WidgetDefinition => ({ id, title: id, variants: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], defaultSize: { cols: 4, rows: 2 }, Component: Noop, ...extra })

function registry() {
  const r = createWidgetRegistry()
  r.register(def('notes', { memberSafe: true, options: [{ key: 'limit', label: 'Limit', kind: 'number', default: 5 }] }))
  r.register(def('secrets', { defaultVariant: 'b' }))
  return r
}

describe('widget registry', () => {
  it('registers, lists and creates instances at the defaults', () => {
    const r = registry()
    expect(r.list().map((d) => d.id)).toEqual(['notes', 'secrets'])
    expect(r.variantsOf('notes')).toEqual(['a', 'b'])
    expect(r.create('notes')).toEqual({ type: 'notes', variant: 'a', cols: 4, rows: 2, options: { limit: 5 } })
    expect(r.create('secrets').variant).toBe('b')
    expect(r.create('notes', { notes: 'b' }).variant).toBe('b')
    expect(r.create('notes', { notes: 'nope' }).variant).toBe('a')
    expect(() => r.create('missing')).toThrow()
  })

  it('validates definitions', () => {
    expect(validateWidget(def('ok'))).toEqual([])
    expect(validateWidget(def('Bad Id')).length).toBeGreaterThan(0)
    expect(validateWidget(def('x', { variants: [] })).length).toBeGreaterThan(0)
    expect(validateWidget(def('x', { defaultSize: { cols: 13, rows: 2 } })).length).toBeGreaterThan(0)
    expect(validateWidget(def('x', { defaultVariant: 'zzz' })).length).toBeGreaterThan(0)
    expect(() => createWidgetRegistry().register(def('Bad Id'))).toThrow(/lowercase/)
  })

  it('knows which widgets are member safe', () => {
    const r = registry()
    expect(r.isMemberSafe('notes')).toBe(true)
    expect(r.isMemberSafe('secrets')).toBe(false)
  })

  it('every example registers and the example layout is valid', () => {
    const r = createWidgetRegistry()
    registerExamples(r)
    expect(r.list().length).toBeGreaterThanOrEqual(10)
    for (const w of EXAMPLE_LAYOUT) {
      expect(r.has(w.type), w.type).toBe(true)
      expect(r.variantsOf(w.type)).toContain(w.variant)
    }
    expect(normalizeWidgetPrefs({ version: 1, layout: EXAMPLE_LAYOUT }, r, []).layout).toEqual(EXAMPLE_LAYOUT)
    // The KPI example ships four variants.
    expect(r.variantsOf('kpi-steps')).toEqual(['card-sparkline', 'card-progress', 'gradient-hero', 'stat-strip'])
  })
})

describe('layout', () => {
  const r = registry()
  const fallback = [instance('notes', 'notes', 'a', 4, 2), instance('secrets', 'secrets', 'b', 6, 2)]
  const prefs = (): WidgetPrefs => normalizeWidgetPrefs(null, r, fallback)

  it('falls back to the default on garbage', () => {
    expect(prefs().layout).toEqual(fallback)
    expect(normalizeWidgetPrefs('garbage', r, fallback).layout).toEqual(fallback)
    expect(normalizeWidgetPrefs({ layout: 'nope' }, r, fallback).layout).toEqual(fallback)
  })

  it('repairs bad tiles and drops unknown ones', () => {
    const p = normalizeWidgetPrefs({ version: 1, layout: [{ id: 'x', type: 'notes', variant: 'nope', cols: 40, rows: 99, options: { limit: 3, evil: { a: 1 } } }, { id: 'y', type: 'gone', variant: 'a', cols: 4, rows: 2 }, { id: 'x', type: 'notes', variant: 'a', cols: 4, rows: 2 }] }, r, fallback)
    expect(p.layout).toEqual([{ id: 'x', type: 'notes', variant: 'a', cols: 4, rows: 2, options: { limit: 3 } }])
  })

  it('keeps an empty saved layout empty', () => {
    expect(normalizeWidgetPrefs({ version: 1, layout: [] }, r, fallback).layout).toEqual([])
  })

  it('restricted viewers only get member-safe widgets', () => {
    const p = normalizeWidgetPrefs({ version: 1, layout: fallback, defaults: { secrets: 'a', notes: 'b' } }, r, fallback, 'restricted')
    expect(p.layout.map((w) => w.type)).toEqual(['notes'])
    expect(p.defaults).toEqual({ notes: 'b' })
    expect(normalizeWidgetPrefs(null, r, fallback, 'restricted').layout.map((w) => w.type)).toEqual(['notes'])
  })

  it('adds with a unique id, up to the cap', () => {
    let p = addWidget(prefs(), r.create('notes'))
    expect(p.layout.at(-1)?.id).toBe('notes-2')
    p = addWidget(p, r.create('notes'))
    expect(p.layout.at(-1)?.id).toBe('notes-3')
    let full = prefs()
    for (let i = 0; i < 40; i++) full = addWidget(full, r.create('notes'))
    expect(full.layout).toHaveLength(MAX_WIDGETS)
  })

  it('moves, resizes, updates and removes', () => {
    const p = prefs()
    expect(moveWidget(p, 'secrets', 0).layout.map((w) => w.id)).toEqual(['secrets', 'notes'])
    expect(moveWidget(p, 'notes', 99).layout.map((w) => w.id)).toEqual(['secrets', 'notes'])
    expect(moveWidget(p, 'notes', 0)).toBe(p)
    expect(moveWidget(p, 'missing', 1)).toBe(p)
    expect(resizeWidget(p, 'notes', { cols: 7.4, rows: 2.5 }).layout[0]).toMatchObject({ cols: 7.5, rows: 2.5 })
    expect(resizeWidget(p, 'missing', { cols: 7 })).toBe(p)
    expect(updateWidget(p, { ...p.layout[0], variant: 'b' }).layout[0].variant).toBe('b')
    expect(removeWidget(p, 'notes').layout.map((w) => w.id)).toEqual(['secrets'])
  })

  it('keeps free sizes from a saved layout', () => {
    const p = normalizeWidgetPrefs({ version: 1, layout: [{ id: 'x', type: 'notes', variant: 'a', cols: 7.52, rows: 2.24 }] }, r, fallback)
    expect(p.layout[0]).toMatchObject({ cols: 7.5, rows: 2.25 })
  })
})
