// Tiles from your data's shape. Describe your tables (or let inferColumns read a few rows) and
// suggestTiles proposes the widgets that fit each table: a number for every measure, a trend when
// there is a date, a breakdown per category, a funnel for a stage column, a calendar for dated
// events, a map for places, a progress set for value-vs-target pairs, a scatter for two measures.
// Add tile then lists them under the table's name, with the real numbers as the preview.
// Pure functions: no React, no fetching. The app (or its Claude) decides where rows come from.

export type ColumnType = 'number' | 'currency' | 'percent' | 'date' | 'time' | 'category' | 'text' | 'id' | 'boolean' | 'lat' | 'lon' | 'place'

export interface Column {
  name: string
  type: ColumnType
  // Plain-words name for titles: "Amount", "Close date". Defaults from the column name.
  label?: string
  // Currency code for 'currency' columns. Defaults to USD.
  currency?: string
  // For a stage column: its values in order (funnel order).
  order?: string[]
  // How a measure adds up: 'sum' (default for currency and counts) or 'avg' (rates, scores).
  agg?: 'sum' | 'avg'
}

export interface Table {
  name: string
  label?: string
  columns: Column[]
}

export type TileKind = 'metric' | 'trend' | 'breakdown' | 'funnel' | 'progress' | 'scatter' | 'calendar' | 'map' | 'list'

export interface TileSuggestion {
  // Stable id from the table, kind and columns; a valid widget id (32 characters at most).
  id: string
  kind: TileKind
  table: string
  title: string
  // Why this tile fits, in plain words (shown under the title in Add tile).
  why: string
  // The columns it reads, by role.
  fields: Partial<Record<'measure' | 'date' | 'category' | 'stage' | 'target' | 'x' | 'y' | 'title' | 'end' | 'lat' | 'lon' | 'place' | 'time', string>>
}

export const labelOf = (c: Pick<Column, 'name' | 'label'>) =>
  c.label ??
  c.name
    .replace(/(_id|Id)$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/^\w/, (m) => m.toUpperCase())

const tableLabel = (t: Table) => t.label ?? labelOf({ name: t.name })
// Widget ids are at most 32 lowercase characters: a readable start plus a short hash of the rest.
const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const hash = (v: string) => {
  let h = 2166136261
  for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36).slice(0, 6)
}
const slug = (table: string, kind: string, ...fields: string[]) => `${clean(table).slice(0, 14).replace(/-+$/, '')}-${kind}-${hash(fields.join('|'))}`

const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+Z?)?$/
const CLOCK = /^\d{1,2}:\d{2}$/
const MONEY = /(amount|revenue|price|cost|spend|balance|arr|mrr|value|total|budget|paid|payment|salary|income)/i
const RATE = /(rate|pct|percent|ratio|share|margin|conversion|score|nps|csat)/i
const TARGET = /(target|goal|quota|budget|limit|plan|capacity|max)/i
const STAGE = /(stage|status|step|phase|state|funnel)/i
const PLACE = /(country|city|region|state_code|location|place|market|geo)/i
const TITLE = /(title|name|subject|summary|description|merchant|event)/i
const END = /(end|until|finish|due)/i

// Reads up to 200 rows and guesses each column's type from its name and values.
export function inferColumns(rows: Array<Record<string, unknown>>): Column[] {
  const sample = rows.slice(0, 200)
  const names = [...new Set(sample.flatMap((r) => Object.keys(r)))]
  return names.map((name): Column => {
    const values = sample.map((r) => r[name]).filter((v) => v !== null && v !== undefined && v !== '')
    const distinct = new Set(values.map(String))
    const all = (test: (v: unknown) => boolean) => values.length > 0 && values.every(test)
    if (/^(lat|latitude)$/i.test(name) && all((v) => typeof v === 'number')) return { name, type: 'lat' }
    if (/^(lon|lng|long|longitude)$/i.test(name) && all((v) => typeof v === 'number')) return { name, type: 'lon' }
    if (all((v) => typeof v === 'boolean')) return { name, type: 'boolean' }
    if (/(^id$|_id$|Id$|uuid)/.test(name)) return { name, type: 'id' }
    if (all((v) => v instanceof Date || (typeof v === 'string' && ISO_DATE.test(v)))) return { name, type: 'date' }
    if (all((v) => typeof v === 'string' && CLOCK.test(v))) return { name, type: 'time' }
    if (all((v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))))) {
      if (RATE.test(name)) return { name, type: 'percent', agg: 'avg' }
      if (MONEY.test(name)) return { name, type: 'currency' }
      return { name, type: 'number' }
    }
    if (PLACE.test(name)) return { name, type: 'place' }
    // Few repeated values reads as a category; many unique ones as free text. A name-like column
    // with every value different is text even in a small sample.
    if (TITLE.test(name) && distinct.size === values.length && values.length > 1) return { name, type: 'text' }
    const repeated = values.length >= 4 && distinct.size <= Math.max(12, values.length * 0.3)
    return { name, type: repeated ? 'category' : 'text' }
  })
}

const isMeasure = (c: Column) => c.type === 'number' || c.type === 'currency' || c.type === 'percent'

// What fits each table, most useful first. `max` caps suggestions per table.
export function suggestTiles(tables: Table[], max = 12): TileSuggestion[] {
  const out: TileSuggestion[] = []
  for (const t of tables) {
    const mine: TileSuggestion[] = []
    const push = (s: Omit<TileSuggestion, 'id' | 'table'>) => mine.push({ ...s, table: t.name, id: slug(t.name, s.kind, ...Object.values(s.fields)) })
    const name = tableLabel(t)
    const measures = t.columns.filter((c) => isMeasure(c) && !TARGET.test(c.name))
    const targets = t.columns.filter((c) => isMeasure(c) && TARGET.test(c.name))
    const date = t.columns.find((c) => c.type === 'date')
    const stage = t.columns.find((c) => c.type === 'category' && (c.order || STAGE.test(c.name)))
    const categories = t.columns.filter((c) => c.type === 'category' && c !== stage)
    const lat = t.columns.find((c) => c.type === 'lat')
    const lon = t.columns.find((c) => c.type === 'lon')
    const place = t.columns.find((c) => c.type === 'place')
    const title = t.columns.find((c) => c.type === 'text' && TITLE.test(c.name)) ?? t.columns.find((c) => c.type === 'text')
    const time = t.columns.find((c) => c.type === 'time' && !END.test(c.name))
    const endTime = t.columns.find((c) => c.type === 'time' && END.test(c.name))
    const first = measures[0]

    // Every table can at least be counted.
    if (!first) push({ kind: 'metric', title: `${name}`, why: 'How many rows there are', fields: {} })
    for (const m of measures.slice(0, 3)) {
      push({ kind: 'metric', title: `${labelOf(m)}`, why: `${m.agg === 'avg' || m.type === 'percent' ? 'Average' : 'Total'} of ${labelOf(m).toLowerCase()} in ${name}`, fields: { measure: m.name, ...(date ? { date: date.name } : {}) } })
      if (date) push({ kind: 'trend', title: `${labelOf(m)} over time`, why: `${labelOf(m)} by ${labelOf(date).toLowerCase()}`, fields: { measure: m.name, date: date.name } })
    }
    if (date && !first) push({ kind: 'trend', title: `${name} over time`, why: `Rows by ${labelOf(date).toLowerCase()}`, fields: { date: date.name } })
    for (const c of categories.slice(0, 2)) push({ kind: 'breakdown', title: `${first ? labelOf(first) : name} by ${labelOf(c).toLowerCase()}`, why: `Ranked by ${labelOf(c).toLowerCase()}`, fields: { category: c.name, ...(first ? { measure: first.name } : {}) } })
    if (stage) push({ kind: 'funnel', title: `${name} by ${labelOf(stage).toLowerCase()}`, why: `How many reach each ${labelOf(stage).toLowerCase()}`, fields: { stage: stage.name, ...(first ? { measure: first.name } : {}) } })
    if (targets[0] && first) push({ kind: 'progress', title: `${labelOf(first)} vs ${labelOf(targets[0]).toLowerCase()}`, why: `Each row against its ${labelOf(targets[0]).toLowerCase()}`, fields: { measure: first.name, target: targets[0].name, ...(title ? { title: title.name } : categories[0] ? { title: categories[0].name } : {}) } })
    if (measures.length >= 2) push({ kind: 'scatter', title: `${labelOf(measures[0])} vs ${labelOf(measures[1])}`, why: 'Whether the two move together', fields: { x: measures[0].name, y: measures[1].name, ...(title ? { title: title.name } : {}) } })
    if (date && title && (time || /event|meeting|appointment|calendar|schedule|bill/i.test(t.name))) push({ kind: 'calendar', title: `${name} calendar`, why: 'Your day or week by the hour', fields: { date: date.name, title: title.name, ...(time ? { time: time.name } : {}), ...(endTime ? { end: endTime.name } : {}) } })
    if ((lat && lon) || place) push({ kind: 'map', title: `${name} on the map`, why: 'Where it happens', fields: { ...(lat && lon ? { lat: lat.name, lon: lon.name } : {}), ...(place ? { place: place.name } : {}), ...(first ? { measure: first.name } : {}) } })
    if (date && title) push({ kind: 'list', title: `Latest ${name.toLowerCase()}`, why: `Newest first by ${labelOf(date).toLowerCase()}`, fields: { date: date.name, title: title.name, ...(first ? { measure: first.name } : {}) } })
    out.push(...mine.slice(0, max))
  }
  return out
}
