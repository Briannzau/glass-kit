// A dashboard layout: an ordered list of widget instances on a 12-column grid.
// Pure functions, no React: safe to run on a server to validate saved layouts.

export type Cols = 3 | 4 | 5 | 6 | 8 | 12
export type Rows = 1 | 2 | 3
export const COLS: readonly Cols[] = [3, 4, 5, 6, 8, 12]
export const ROWS: readonly Rows[] = [1, 2, 3]
export const MAX_WIDGETS = 24

export type OptionValue = string | number | boolean

export interface WidgetInstance {
  id: string
  // The registered widget id (WidgetDefinition.id).
  type: string
  variant: string
  cols: Cols
  rows: Rows
  options: Record<string, OptionValue>
}

export interface WidgetPrefs {
  version: 1
  layout: WidgetInstance[]
  // Default variant per widget type; new tiles start in it.
  defaults: Record<string, string>
}

// What normalize needs to know about the registry.
export interface LayoutCatalog {
  has(type: string): boolean
  variantsOf(type: string): string[]
  // Restricted viewers (a shared or guest view) only get widgets marked memberSafe.
  isMemberSafe(type: string): boolean
}

export type Audience = 'full' | 'restricted'

export const instance = (id: string, type: string, variant: string, cols: Cols, rows: Rows, options: WidgetInstance['options'] = {}): WidgetInstance => ({ id, type, variant, cols, rows, options })

export const snapCols = (want: number): Cols => COLS.reduce((best, c) => (Math.abs(c - want) < Math.abs(best - want) ? c : best), COLS[0])

// Anything read from storage goes through here: unknown types, bad variants, odd sizes and
// junk options are dropped or repaired instead of breaking the page.
export function normalizeWidgetPrefs(input: unknown, catalog: LayoutCatalog, fallback: WidgetInstance[], audience: Audience = 'full'): WidgetPrefs {
  const allowed = (type: string) => catalog.has(type) && (audience === 'full' || catalog.isMemberSafe(type))
  const base: WidgetPrefs = { version: 1, layout: fallback.filter((w) => allowed(w.type)), defaults: {} }
  if (!input || typeof input !== 'object') return base
  const raw = input as Partial<WidgetPrefs>
  const seen = new Set<string>()
  const layout = Array.isArray(raw.layout)
    ? raw.layout
        .filter((i): i is WidgetInstance => !!i && typeof i === 'object' && typeof i.type === 'string' && allowed(i.type))
        .filter((i) => typeof i.id === 'string' && i.id.length > 0 && !seen.has(i.id) && (seen.add(i.id), true))
        .slice(0, MAX_WIDGETS)
        .map((i) => {
          const variants = catalog.variantsOf(i.type)
          return {
            id: i.id.slice(0, 64),
            type: i.type,
            variant: variants.includes(i.variant) ? i.variant : variants[0],
            cols: COLS.includes(i.cols) ? i.cols : 4,
            rows: ROWS.includes(i.rows) ? i.rows : 2,
            options: Object.fromEntries(
              Object.entries(i.options ?? {})
                .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
                .slice(0, 12)
                .map(([k, v]) => [k.slice(0, 32), typeof v === 'string' ? v.slice(0, 64) : v])
            ),
          }
        })
    : null
  const defaults: WidgetPrefs['defaults'] = {}
  for (const [type, v] of Object.entries(raw.defaults ?? {})) if (allowed(type) && typeof v === 'string' && catalog.variantsOf(type).includes(v)) defaults[type] = v
  return { version: 1, layout: layout ?? base.layout, defaults }
}

// A unique id for a new tile of this type: type-1, type-2, ...
export function nextId(layout: WidgetInstance[], type: string): string {
  let n = layout.filter((w) => w.type === type).length + 1
  while (layout.some((w) => w.id === `${type}-${n}`)) n++
  return `${type}-${n}`
}

export function addWidget(prefs: WidgetPrefs, tile: Omit<WidgetInstance, 'id'>): WidgetPrefs {
  if (prefs.layout.length >= MAX_WIDGETS) return prefs
  return { ...prefs, layout: [...prefs.layout, { ...tile, id: nextId(prefs.layout, tile.type) }] }
}

export const removeWidget = (prefs: WidgetPrefs, id: string): WidgetPrefs => ({ ...prefs, layout: prefs.layout.filter((w) => w.id !== id) })

export const updateWidget = (prefs: WidgetPrefs, next: WidgetInstance): WidgetPrefs => ({ ...prefs, layout: prefs.layout.map((w) => (w.id === next.id ? next : w)) })

// Moves a tile to another index (clamped). Used by drag and by the keyboard.
export function moveWidget(prefs: WidgetPrefs, id: string, to: number): WidgetPrefs {
  const from = prefs.layout.findIndex((w) => w.id === id)
  if (from < 0) return prefs
  const target = Math.max(0, Math.min(prefs.layout.length - 1, to))
  if (target === from) return prefs
  const layout = [...prefs.layout]
  const [tile] = layout.splice(from, 1)
  layout.splice(target, 0, tile)
  return { ...prefs, layout }
}

export function resizeWidget(prefs: WidgetPrefs, id: string, size: { cols?: number; rows?: number }): WidgetPrefs {
  return {
    ...prefs,
    layout: prefs.layout.map((w) =>
      w.id === id ? { ...w, cols: size.cols === undefined ? w.cols : snapCols(size.cols), rows: size.rows === undefined ? w.rows : (Math.max(1, Math.min(3, Math.round(size.rows))) as Rows) } : w
    ),
  }
}
