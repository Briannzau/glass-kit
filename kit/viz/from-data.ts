// Turns suggestTiles' suggestions plus rows into real widgets (Add tile entries with live numbers).
//   const tables = [{ name: 'opportunities', columns: inferColumns(rows) }]
//   for (const def of tilesFromData(tables, { opportunities: rows })) registry.register(def)
// Each widget lands in Add tile under its table's name. Rows can come from anywhere (a warehouse
// query, an API, a CSV): this only aggregates what it is given. Aggregations are deliberately
// simple (sum, average, count, group by); anything fancier belongs in the app's own query.
import type { WidgetDefinition } from '../widgets/registry'
import { calendarWidget, type CalendarData } from '../widgets/examples/Calendar'
import { listWidget } from '../widgets/examples/List'
import { breakdownWidget, funnelWidget, metricWidget, progressSetWidget, scatterWidget, trendWidget } from './widgets'
import { labelOf, suggestTiles, type Column, type Table, type TileSuggestion } from './schema'
import type { NumFormat } from './scale'

type Row = Record<string, unknown>

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN)
const iso = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'string' ? v.slice(0, 10) : '')

export function formatFor(c: Column | undefined): NumFormat {
  if (!c) return { maximumFractionDigits: 0 }
  if (c.type === 'currency') return { style: 'currency', currency: c.currency ?? 'USD', notation: 'compact', maximumFractionDigits: 1 }
  if (c.type === 'percent') return { style: 'percent', maximumFractionDigits: 1 }
  return { notation: 'compact', maximumFractionDigits: 1 }
}

const aggregate = (rows: Row[], c: Column | undefined) => {
  if (!c) return rows.length
  const vals = rows.map((r) => num(r[c.name])).filter(Number.isFinite)
  if (vals.length === 0) return 0
  const sum = vals.reduce((a, b) => a + b, 0)
  return c.agg === 'avg' || c.type === 'percent' ? sum / vals.length : sum
}

// Buckets by month, or by day when the data spans under ~10 weeks. Keys are ISO dates, oldest first.
export function bucketByTime(rows: Row[], date: string, measure: Column | undefined): Array<{ x: string; y: number }> {
  const dated = rows.filter((r) => iso(r[date]))
  if (dated.length === 0) return []
  const days = dated.map((r) => iso(r[date])).sort()
  const span = (Date.parse(days[days.length - 1]) - Date.parse(days[0])) / 86_400_000
  const key = (d: string) => (span < 70 ? d : `${d.slice(0, 7)}-01`)
  const groups = new Map<string, Row[]>()
  for (const r of dated) {
    const k = key(iso(r[date]))
    groups.set(k, [...(groups.get(k) ?? []), r])
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([x, rs]) => ({ x, y: aggregate(rs, measure) }))
}

export function groupBy(rows: Row[], by: string, measure: Column | undefined, order?: string[]): Array<{ label: string; value: number }> {
  const groups = new Map<string, Row[]>()
  for (const r of rows) {
    const k = String(r[by] ?? 'Unknown')
    groups.set(k, [...(groups.get(k) ?? []), r])
  }
  const parts = [...groups.entries()].map(([label, rs]) => ({ label, value: aggregate(rs, measure) }))
  if (order) return order.filter((o) => groups.has(o)).map((o) => parts.find((p) => p.label === o)!)
  return parts.sort((a, b) => b.value - a.value)
}

export interface FromDataOptions {
  // ISO date the calendar treats as today. Defaults to the real today.
  today?: string
  // Only these suggestion kinds.
  kinds?: TileSuggestion['kind'][]
  // Maps need a globe (optional `cobe` peer). Pass the factory to get map tiles; without it,
  // places show as a ranked breakdown.
  globe?: (opts: { id: string; title: string; description?: string; category?: string; data: { places: Array<{ label: string; lat: number; lon: number; value: number }>; label: string; format?: Intl.NumberFormatOptions } }) => WidgetDefinition<any> // eslint-disable-line @typescript-eslint/no-explicit-any
}

// One widget per suggestion, its data computed from the rows.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function tilesFromData(tables: Table[], rowsByTable: Record<string, Row[]>, opts: FromDataOptions = {}): WidgetDefinition<any>[] {
  const today = opts.today ?? new Date().toISOString().slice(0, 10)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const out: WidgetDefinition<any>[] = []
  for (const s of suggestTiles(tables)) {
    if (opts.kinds && !opts.kinds.includes(s.kind)) continue
    const table = tables.find((t) => t.name === s.table)!
    const rows = rowsByTable[s.table] ?? []
    const col = (role: keyof TileSuggestion['fields']) => table.columns.find((c) => c.name === s.fields[role])
    const measure = col('measure')
    const format = formatFor(measure)
    const base = { id: s.id, title: s.title, description: s.why, category: table.label ?? labelOf({ name: table.name }) }
    switch (s.kind) {
      case 'metric': {
        const date = s.fields.date
        const trend = date ? bucketByTime(rows, date, measure).map((p) => p.y) : undefined
        const series = trend && trend.length > 1 ? trend : undefined
        out.push(metricWidget({ ...base, data: { label: s.title, value: aggregate(rows, measure), format, trend: series?.slice(-12) } }))
        break
      }
      case 'trend': {
        const points = bucketByTime(rows, s.fields.date!, measure)
        const last = points[points.length - 1]
        const prev = points[points.length - 2]
        out.push(trendWidget({ ...base, data: { series: [{ name: s.title, points }], format, headline: last ? { label: s.title, value: last.y, previous: prev?.y ?? null } : undefined } }))
        break
      }
      case 'breakdown':
        out.push(breakdownWidget({ ...base, data: { parts: groupBy(rows, s.fields.category!, measure), format, limit: 8 } }))
        break
      case 'funnel':
        // Without an explicit order, stages sort naturally ("Stage 1" before "Stage 2").
        const order = col('stage')?.order ?? [...new Set(rows.map((r) => String(r[s.fields.stage!] ?? 'Unknown')))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
        // A funnel counts what reached each stage: rows at that stage or any later one.
        const at = groupBy(rows, s.fields.stage!, measure, order)
        const stages = at.map((st, i) => ({ label: st.label, value: measure?.agg === 'avg' || measure?.type === 'percent' ? st.value : at.slice(i).reduce((sum, x) => sum + x.value, 0) }))
        out.push(funnelWidget({ ...base, data: { stages, format } }))
        break
      case 'progress': {
        const target = col('target')!
        const label = s.fields.title
        const items = rows.slice(0, 6).map((r, i) => ({ label: label ? String(r[label]) : `Row ${i + 1}`, value: num(r[measure!.name]) || 0, max: num(r[target.name]) || 0 })).filter((it) => it.max > 0)
        out.push(progressSetWidget({ ...base, data: { items, format } }))
        break
      }
      case 'scatter': {
        const x = col('x')!
        const y = col('y')!
        const label = s.fields.title
        const points = rows.map((r, i) => ({ label: label ? String(r[label]) : `Row ${i + 1}`, x: num(r[x.name]), y: num(r[y.name]) })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).slice(0, 300)
        out.push(scatterWidget({ ...base, data: { points, xLabel: labelOf(x), yLabel: labelOf(y), xFormat: formatFor(x), yFormat: formatFor(y) } }))
        break
      }
      case 'calendar': {
        const days = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${today}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10))
        const data: CalendarData = {
          today,
          days: days.map((d) => ({
            date: d,
            events: rows
              .filter((r) => iso(r[s.fields.date!]) === d)
              .map((r, i) => ({ id: `${d}-${i}`, time: s.fields.time ? String(r[s.fields.time] ?? 'All day') : 'All day', end: s.fields.end ? String(r[s.fields.end] ?? '') || undefined : undefined, title: String(r[s.fields.title!] ?? '') })),
          })),
        }
        out.push(calendarWidget({ ...base, data, defaultVariant: 'week' }))
        break
      }
      case 'map': {
        if (opts.globe && s.fields.lat && s.fields.lon) {
          const places = rows.map((r, i) => ({ label: s.fields.place ? String(r[s.fields.place]) : `Point ${i + 1}`, lat: num(r[s.fields.lat!]), lon: num(r[s.fields.lon!]), value: measure ? num(r[measure.name]) || 0 : 1 })).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
          out.push(opts.globe({ ...base, data: { places, label: s.title, format: typeof format === 'function' ? undefined : format } }))
        } else if (s.fields.place) {
          out.push(breakdownWidget({ ...base, data: { parts: groupBy(rows, s.fields.place, measure), format, limit: 8 } }))
        }
        break
      }
      case 'list': {
        const date = s.fields.date!
        const items = [...rows]
          .sort((a, b) => iso(b[date]).localeCompare(iso(a[date])))
          .slice(0, 8)
          .map((r, i) => ({ id: String(i), title: String(r[s.fields.title!] ?? ''), meta: iso(r[date]), value: measure ? num(r[measure.name]) : undefined }))
        out.push(listWidget({ ...base, data: { items, format: typeof format === 'function' ? undefined : format } }))
        break
      }
    }
  }
  return out
}
