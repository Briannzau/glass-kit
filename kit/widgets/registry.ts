// The widget registry. A widget declares what it is (id, title, variants, size) and where
// its data comes from (a `useData()` hook or a static `data` value). The grid, the "..." menu,
// the Add tile sheet and the Studio previews all read from here.
import type React from 'react'
import { type Cols, type LayoutCatalog, type OptionValue, type Rows, type WidgetInstance } from './layout'
import { COLUMNS, MAX_ROWS, MIN_COLS, MIN_ROWS } from './pack'

export interface VariantDef {
  id: string
  label: string
}

export interface OptionField {
  key: string
  label: string
  kind: 'select' | 'toggle' | 'number'
  choices?: Array<{ value: string; label: string }>
  default: OptionValue
}

export interface WidgetProps<D = unknown> {
  instance: WidgetInstance
  // The definition's title, for the card header.
  title: string
  data: D
  // The "..." menu for this tile (null in previews). Put it in WidgetCard's `menu` slot.
  menu: React.ReactNode
  onChange: (next: WidgetInstance) => void
}

export interface WidgetDefinition<D = unknown> {
  id: string
  title: string
  description?: string
  // The Add tile sheet groups by this.
  category?: string
  variants: VariantDef[]
  defaultVariant?: string
  defaultSize: { cols: Cols; rows: Rows }
  options?: OptionField[]
  // True when the widget shows nothing private, so restricted (shared, guest) views may show it.
  memberSafe?: boolean
  // Live data. Return undefined while loading: the grid shows the skeleton.
  useData?: () => D | undefined
  // Or a fixed value (sample data, server-rendered props).
  data?: D
  Component: React.ComponentType<WidgetProps<D>>
  Skeleton?: React.ComponentType
}

export interface WidgetRegistry extends LayoutCatalog {
  register<D>(def: WidgetDefinition<D>): void
  unregister(id: string): void
  get(id: string): WidgetDefinition | null
  list(): WidgetDefinition[]
  // A fresh instance of a widget at its default size, variant and options.
  create(type: string, defaults?: Record<string, string>): Omit<WidgetInstance, 'id'>
}

// Loose on purpose: checks shape, not data types.
export function validateWidget(def: Pick<WidgetDefinition<never>, 'id' | 'title' | 'variants' | 'defaultVariant' | 'defaultSize'> & { Component: unknown }): string[] {
  const errors: string[] = []
  if (!/^[a-z0-9][a-z0-9-]{0,31}$/.test(def.id ?? '')) errors.push('id must be lowercase letters, digits and dashes')
  if (!def.title) errors.push('title is required')
  if (!Array.isArray(def.variants) || def.variants.length === 0) errors.push('at least one variant is required')
  if (def.defaultVariant && !def.variants?.some((v) => v.id === def.defaultVariant)) errors.push(`defaultVariant "${def.defaultVariant}" is not a variant`)
  const { cols, rows } = def.defaultSize ?? {}
  if (!(cols >= MIN_COLS && cols <= COLUMNS) || !(rows >= MIN_ROWS && rows <= MAX_ROWS)) errors.push(`defaultSize must be ${MIN_COLS} to ${COLUMNS} cols and ${MIN_ROWS} to ${MAX_ROWS} rows`)
  if (typeof def.Component !== 'function' && typeof def.Component !== 'object') errors.push('Component is required')
  return errors
}

export function createWidgetRegistry(): WidgetRegistry {
  const defs = new Map<string, WidgetDefinition>()
  return {
    register(def) {
      const errors = validateWidget(def)
      if (errors.length) throw new Error(`Widget "${def.id}": ${errors.join('; ')}`)
      defs.set(def.id, def as WidgetDefinition)
    },
    unregister: (id) => void defs.delete(id),
    get: (id) => defs.get(id) ?? null,
    list: () => [...defs.values()],
    has: (id) => defs.has(id),
    variantsOf: (id) => defs.get(id)?.variants.map((v) => v.id) ?? [],
    isMemberSafe: (id) => !!defs.get(id)?.memberSafe,
    create(type, defaults = {}) {
      const def = defs.get(type)
      if (!def) throw new Error(`Unknown widget "${type}"`)
      const variant = defaults[type] && def.variants.some((v) => v.id === defaults[type]) ? defaults[type] : (def.defaultVariant ?? def.variants[0].id)
      return { type, variant, cols: def.defaultSize.cols, rows: def.defaultSize.rows, options: Object.fromEntries((def.options ?? []).map((o) => [o.key, o.default])) }
    },
  }
}

// The app-wide registry most projects use. Make your own with createWidgetRegistry() for tests or
// a second dashboard, and pass it to <WidgetGrid registry={...}>.
export const widgets = createWidgetRegistry()
export const registerWidget = <D,>(def: WidgetDefinition<D>) => widgets.register(def)
