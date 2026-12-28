// Pure helpers for the viz layer: ticks, scales, stacking, deltas, formatting.
// No React here, so every rule is unit tested (scale.test.ts).

export type GoodWhen = 'up' | 'down' | 'neutral'
export type Tone = 'positive' | 'negative' | 'warning' | 'neutral'

// Clean axis ticks: 0 / 250 / 500, 0 / 10K / 20K. Always includes the min (0 when the data is positive).
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1]
  if (min === max) max = min + 1
  const span = max - min
  const raw = span / Math.max(1, count)
  const mag = 10 ** Math.floor(Math.log10(raw))
  // The smallest clean step that needs at most count + 1 intervals.
  const intervals = (s: number) => Math.ceil(max / s - 1e-9) - Math.floor(min / s + 1e-9)
  const step = [1, 2, 2.5, 5, 10, 20].map((m) => m * mag).find((s) => intervals(s) <= count + 1) ?? 20 * mag
  const lo = Math.floor(min / step + 1e-9) * step
  const hi = Math.ceil(max / step - 1e-9) * step
  const ticks: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks
}

// [min, max] over every value, anchored at zero (bars and areas start from a baseline).
export function domain(values: number[], { zero = true }: { zero?: boolean } = {}): [number, number] {
  const finite = values.filter(Number.isFinite)
  if (!finite.length) return [0, 1]
  let lo = Math.min(...finite)
  let hi = Math.max(...finite)
  if (zero) {
    lo = Math.min(0, lo)
    hi = Math.max(0, hi)
  }
  if (lo === hi) hi = lo + 1
  return [lo, hi]
}

export const linear = (d0: number, d1: number, r0: number, r1: number) => (v: number) => (d1 === d0 ? r0 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0))

// Stack series point by point. Returns [y0, y1] per series per index (negative values stack down).
export function stack(series: number[][]): Array<Array<[number, number]>> {
  const n = Math.max(0, ...series.map((s) => s.length))
  const pos = new Array(n).fill(0)
  const neg = new Array(n).fill(0)
  return series.map((s) =>
    Array.from({ length: n }, (_, i) => {
      const v = s[i] ?? 0
      if (v >= 0) {
        const y0 = pos[i]
        pos[i] += v
        return [y0, pos[i]] as [number, number]
      }
      const y0 = neg[i]
      neg[i] += v
      return [y0, neg[i]] as [number, number]
    })
  )
}

export interface Delta {
  abs: number
  // null when the previous value is zero (no meaningful percent).
  pct: number | null
  dir: 'up' | 'down' | 'flat'
}

export function delta(current: number, previous: number | null | undefined): Delta | null {
  if (previous == null || !Number.isFinite(previous) || !Number.isFinite(current)) return null
  const abs = current - previous
  const pct = previous === 0 ? null : abs / Math.abs(previous)
  const dir = Math.abs(abs) < 1e-9 ? 'flat' : abs > 0 ? 'up' : 'down'
  return { abs, pct, dir }
}

// Direction × whether up is good. "Spend up" is bad; "revenue up" is good; flat is neutral.
export function toneFor(dir: Delta['dir'], goodWhen: GoodWhen = 'up'): Tone {
  if (dir === 'flat' || goodWhen === 'neutral') return 'neutral'
  return (dir === 'up') === (goodWhen === 'up') ? 'positive' : 'negative'
}

// Severity of a value against thresholds, for meters and gauges. `warn`/`bad` are fractions of max.
export function severity(value: number, max: number, { warn = 0.75, bad = 0.9, goodWhen = 'down' }: { warn?: number; bad?: number; goodWhen?: 'up' | 'down' } = {}): Tone {
  const f = max > 0 ? value / max : 0
  if (goodWhen === 'down') return f >= bad ? 'negative' : f >= warn ? 'warning' : 'positive'
  // Higher is better (quota attainment, health): low is bad.
  return f <= 1 - bad ? 'negative' : f <= 1 - warn ? 'warning' : 'positive'
}

// Bar charts run horizontally when any label is longer than 8 characters, so labels never clip.
export const wantsHorizontal = (labels: string[], limit = 8) => labels.some((l) => l.length > limit)

export const truncate = (s: string, n = 24) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

// Number formatting. A format is either Intl options or a function.
export type NumFormat = Intl.NumberFormatOptions | ((n: number) => string)

export function fmt(n: number, format: NumFormat = {}): string {
  if (typeof format === 'function') return format(n)
  // minimumFractionDigits is pinned: currency defaults it to 2, and engines disagree on how that
  // meets a lower maximum ("$408K" in Chrome, "$408.0K" in Node), which breaks hydration.
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1, ...format }).format(n)
}

// Axis ticks: full under 10,000, compact past it. One style per axis (decided by the largest tick).
export function tickFormat(ticks: number[], format: NumFormat = {}): (n: number) => string {
  if (typeof format === 'function') return format
  const big = Math.max(...ticks.map(Math.abs)) >= 10000
  return (n) => new Intl.NumberFormat('en-US', { ...format, notation: big ? 'compact' : 'standard', minimumFractionDigits: 0, maximumFractionDigits: big ? 1 : (format.maximumFractionDigits ?? 1) }).format(n)
}

export function fmtDelta(d: Delta, format: NumFormat = {}, mode: 'pct' | 'abs' = 'pct'): string {
  const sign = d.dir === 'down' ? '−' : d.dir === 'up' ? '+' : ''
  if (mode === 'pct' && d.pct !== null) return `${sign}${new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: Math.abs(d.pct) < 0.1 ? 1 : 0 }).format(Math.abs(d.pct))}`
  return `${sign}${fmt(Math.abs(d.abs), format)}`
}

// Series colors in a fixed order. The theme's chart-4 and chart-5 sit on warning and positive hues,
// so they come last: the first four series never look like a status.
export const SERIES_ORDER = [1, 2, 3, 6, 4, 5] as const
export const seriesColor = (i: number) => `var(--chart-${SERIES_ORDER[Math.min(i, SERIES_ORDER.length - 1)]})`
export const TONE_COLOR: Record<Tone, string> = { positive: 'var(--positive)', negative: 'var(--negative)', warning: 'var(--warning)', neutral: 'var(--accent-1)' }
export const TONE_TEXT: Record<Tone, string> = { positive: 'text-positive', negative: 'text-negative', warning: 'text-warning', neutral: 'text-muted' }

const ISO = /^\d{4}-\d{2}-\d{2}/
// "2026-11-04" -> "Nov 4"; any other label unchanged.
export const shortLabel = (s: string) => (ISO.test(s) ? new Date(`${s.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : s)

// Which x indices get a tick label: first, last, and evenly spaced between, at most `max`.
export function xTickIndices(n: number, max = 5): number[] {
  if (n <= 0) return []
  if (n <= max) return Array.from({ length: n }, (_, i) => i)
  const out = new Set<number>([0, n - 1])
  const step = (n - 1) / (max - 1)
  for (let k = 1; k < max - 1; k++) out.add(Math.round(k * step))
  return [...out].sort((a, b) => a - b)
}
