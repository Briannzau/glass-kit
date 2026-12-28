'use client'

// The viz chart set. Hand-rolled SVG in real pixels (measured), colors from theme variables,
// motion from the theme (useEnter), and for every chart: role="img" with a sentence, a hover
// tooltip, a legend for two or more series and a hidden table twin. Rules: DASHBOARDS.md.
import { motion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import { useEnter } from '../components/theme/ThemeProvider'
import Num from '../components/motion/Num'
import { cn } from '../lib/cn'
import { ChartTip, Legend, SrTable, useSize, type TipRow } from './frame'
import {
  delta as deltaOf,
  domain,
  fmt,
  fmtDelta,
  linear,
  niceTicks,
  seriesColor,
  severity,
  shortLabel,
  stack,
  tickFormat,
  TONE_COLOR,
  TONE_TEXT,
  toneFor,
  truncate,
  wantsHorizontal,
  xTickIndices,
  type Delta,
  type GoodWhen,
  type NumFormat,
  type Tone,
} from './scale'

const AXIS = 'fill-[var(--text-muted)] text-[11px]'

function Reveal({ id, w, h }: { id: string; w: number; h: number }) {
  const draw = useEnter()
  return (
    <clipPath id={id}>
      {/* scaleX, not width: the box can resize mid-animation (grid tiles measure late) and the reveal still ends full. */}
      <motion.rect x={-12} y={-12} width={w + 24} height={h + 24} style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={draw} />
    </clipPath>
  )
}

// ─── Figures ────────────────────────────────────────────────────────────────

export function DeltaBadge({ delta, goodWhen = 'up', format, mode = 'pct', label, className }: { delta: Delta | null; goodWhen?: GoodWhen; format?: NumFormat; mode?: 'pct' | 'abs'; label?: string; className?: string }) {
  if (!delta) return null
  const tone = toneFor(delta.dir, goodWhen)
  const arrow = delta.dir === 'up' ? '↑' : delta.dir === 'down' ? '↓' : '→'
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs', className)}>
      <span className={cn('num inline-flex items-center gap-0.5 rounded-full bg-surface-2 px-1.5 py-0.5 font-medium', TONE_TEXT[tone])}>
        <span aria-hidden>{arrow}</span>
        {fmtDelta(delta, format, mode)}
      </span>
      {label && <span className="text-muted">{label}</span>}
    </span>
  )
}

export function Spark({ values, tone = 'neutral', className, label }: { values: number[]; tone?: Tone; className?: string; label: string }) {
  const id = useId()
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const n = values.length
  const [lo, hi] = domain(values, { zero: false })
  const x = linear(0, Math.max(1, n - 1), 3, Math.max(4, width - 4))
  const y = linear(lo, hi, Math.max(4, height - 3), 3)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const color = TONE_COLOR[tone]
  return (
    <div ref={ref} className={cn('w-full', className ?? 'h-10')} role="img" aria-label={label}>
      {width > 0 && n > 1 && (
        <svg width={width} height={height} className="overflow-visible">
          <defs>
            <linearGradient id={`${id}-f`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.18" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
            <Reveal id={`${id}-r`} w={width} h={height} />
          </defs>
          <g clipPath={`url(#${id}-r)`}>
            <path d={`${d}L${x(n - 1)},${height}L${x(0)},${height}Z`} fill={`url(#${id}-f)`} />
            <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <circle cx={x(n - 1)} cy={y(values[n - 1])} r="3.5" fill={color} stroke="var(--bg)" strokeWidth="2" />
        </svg>
      )}
    </div>
  )
}

export interface StatProps {
  label: string
  value: number
  format?: NumFormat
  // Pass `previous` and the delta is computed, or pass `delta` directly.
  previous?: number | null
  delta?: Delta | null
  deltaMode?: 'pct' | 'abs'
  // "vs last month"
  deltaLabel?: string
  goodWhen?: GoodWhen
  trend?: number[]
  // One muted line under the number when there is no delta: "of $4,000 budget".
  hint?: string
  // Text to show instead of the formatted number ("Mar 2027", "Dec 15"). Keeps value for sorting and a11y.
  display?: string
  size?: 'sm' | 'md' | 'hero'
  // 'compact' draws a shorter sparkline for one-row tiles.
  trendPlacement?: 'below' | 'compact'
  // Hide the label when the card header already shows it.
  hideLabel?: boolean
  href?: string
  className?: string
}

// The number is the biggest thing. Label above, one delta line below, an optional sparkline.
export function Stat({ label, value, format, previous, delta, deltaMode = 'pct', deltaLabel, goodWhen = 'up', trend, hint, display, size = 'md', trendPlacement = 'below', hideLabel, href, className }: StatProps) {
  const d = delta !== undefined ? delta : deltaOf(value, previous)
  const tone = d ? toneFor(d.dir, goodWhen) : 'neutral'
  const big = size === 'hero' ? 'text-4xl md:text-5xl' : size === 'sm' ? 'text-xl' : 'text-2xl md:text-[1.75rem]'
  const spark = trend && trend.length > 1 ? <Spark className={trendPlacement === 'compact' ? 'mt-1.5 h-7' : 'mt-2 h-10'} values={trend} tone={tone} label={`${label} trend, ${trend.length} points`} /> : null
  const figure = (
    <div className="min-w-0">
      {!hideLabel && <p className="truncate text-xs font-medium text-muted">{label}</p>}
      <p className={cn('font-semibold tracking-tight', !hideLabel && 'mt-1', big)}>
        {display !== undefined ? <span>{display}</span> : typeof format === 'function' ? <span>{format(value)}</span> : <Num value={value} format={{ minimumFractionDigits: 0, maximumFractionDigits: 1, ...format }} />}
      </p>
      {d ? <DeltaBadge className="mt-1" delta={d} goodWhen={goodWhen} format={format} mode={deltaMode} label={deltaLabel} /> : hint ? <p className="mt-1 truncate text-xs text-muted">{hint}</p> : null}
    </div>
  )
  const body = <>{figure}{spark}</>
  return href ? (
    <a href={href} className={cn('group block min-w-0 rounded-[calc(var(--radius)*0.5)] outline-offset-4', className)}>{body}</a>
  ) : (
    <div className={cn('min-w-0', className)}>{body}</div>
  )
}

// ─── Time series ────────────────────────────────────────────────────────────

export interface SeriesPoint {
  // ISO date or any label.
  x: string
  y: number
}

export interface Series {
  name: string
  points: SeriesPoint[]
  // A comparison series (last period, budget): drawn thin and muted, never filled.
  muted?: boolean
}

export interface TrendProps {
  series: Series[]
  kind?: 'line' | 'area' | 'stacked'
  format?: NumFormat
  // A horizontal reference: budget, quota, limit.
  target?: { value: number; label: string }
  // Fixed height in px; omit to fill the parent (min 160).
  height?: number
  // Floor when filling the parent (grid tiles pass a smaller one).
  minHeight?: number
  label: string
  className?: string
}

export function TrendChart({ series, kind = 'area', format, target, height, minHeight = 160, label, className }: TrendProps) {
  const id = useId()
  const [ref, size] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const main = series.filter((s) => !s.muted)
  const xs = (series.find((s) => !s.muted) ?? series[0])?.points.map((p) => p.x) ?? []
  const n = xs.length
  const stacked = kind === 'stacked' ? stack(main.map((s) => s.points.map((p) => p.y))) : null
  const all = [...series.flatMap((s) => s.points.map((p) => p.y)), ...(stacked ? stacked.flat().map((p) => p[1]) : []), target?.value ?? 0]
  const [lo, hi] = domain(all)
  const ticks = niceTicks(lo, hi, 3)
  const tf = tickFormat(ticks, format)
  const left = Math.max(...ticks.map((t) => tf(t).length)) * 6.5 + 10
  const W = size.width
  const H = height ?? Math.max(minHeight, size.height)
  const bottom = 22
  const x = linear(0, Math.max(1, n - 1), left, Math.max(left + 1, W - 8))
  const y = linear(ticks[0], ticks.at(-1)!, H - bottom, 8)
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const legend = main.map((s, i) => ({ label: s.name, color: seriesColor(i) }))
  const muted = series.filter((s) => s.muted)
  const last = main[0]?.points.at(-1)

  const tipRows: TipRow[] = hover === null ? [] : [...main.map((s, i) => ({ label: s.name, value: fmt(s.points[hover]?.y ?? 0, format), color: seriesColor(i) })), ...muted.map((s) => ({ label: s.name, value: fmt(s.points[hover]?.y ?? 0, format), color: 'var(--text-muted)' }))]
  const summary = `${label}: ${main.map((s) => `${s.name} ${fmt(s.points.at(-1)?.y ?? 0, format)}`).join(', ')}${n ? `, ${shortLabel(xs[0])} to ${shortLabel(xs[n - 1])}` : ''}`

  return (
    <div className={cn('flex min-h-0 w-full flex-col gap-2', height === undefined && 'h-full', className)}>
      <Legend items={[...legend, ...muted.map((s) => ({ label: s.name, color: 'var(--text-muted)' }))]} />
      <div ref={ref} className={cn('relative w-full touch-none', height === undefined && 'flex-1')} style={{ height, minHeight: height ?? minHeight }}>
        {W > 0 && n > 0 && (
          <svg
            width={W}
            height={H}
            role="img"
            aria-label={summary}
            className="absolute inset-0 overflow-visible"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              const i = Math.round(((e.clientX - r.left - left) / Math.max(1, W - 8 - left)) * (n - 1))
              setHover(Math.max(0, Math.min(n - 1, i)))
            }}
            onPointerLeave={() => setHover(null)}
          >
            <defs>
              <Reveal id={`${id}-r`} w={W} h={H} />
              {main.map((_, i) => (
                <linearGradient key={i} id={`${id}-f${i}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={seriesColor(i)} stopOpacity={kind === 'stacked' ? 0.5 : 0.22} />
                  <stop offset="1" stopColor={seriesColor(i)} stopOpacity={kind === 'stacked' ? 0.3 : 0} />
                </linearGradient>
              ))}
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={W - 8} y1={y(t)} y2={y(t)} stroke="var(--track)" />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className={AXIS}>{tf(t)}</text>
              </g>
            ))}
            {xTickIndices(n, W < 420 ? 3 : 5).map((i) => (
              <text key={i} x={x(i)} y={H - 4} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className={AXIS}>{shortLabel(xs[i])}</text>
            ))}
            {muted.map((s) => <path key={s.name} d={path(s.points.map((p) => p.y))} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />)}
            <g clipPath={`url(#${id}-r)`}>
              {stacked
                ? stacked.map((band, i) => {
                    const top = band.map((b, j) => `${j ? 'L' : 'M'}${x(j).toFixed(1)},${y(b[1]).toFixed(1)}`).join('')
                    const base = band.map((b, j) => `L${x(j).toFixed(1)},${y(b[0]).toFixed(1)}`).reverse().join('')
                    return (
                      <g key={i}>
                        <path d={`${top}${base}Z`} fill={`url(#${id}-f${i})`} />
                        <path d={top} fill="none" stroke={seriesColor(i)} strokeWidth="2" strokeLinejoin="round" />
                      </g>
                    )
                  })
                : main.map((s, i) => {
                    const d = path(s.points.map((p) => p.y))
                    return (
                      <g key={s.name}>
                        {kind === 'area' && <path d={`${d}L${x(s.points.length - 1)},${y(Math.max(lo, 0))}L${x(0)},${y(Math.max(lo, 0))}Z`} fill={`url(#${id}-f${i})`} />}
                        <path d={d} fill="none" stroke={seriesColor(i)} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                      </g>
                    )
                  })}
            </g>
            {target && (
              <g>
                <line x1={left} x2={W - 8} y1={y(target.value)} y2={y(target.value)} stroke="var(--text-muted)" strokeWidth="1" />
                <text x={left + 6} y={y(target.value) - 5} className={AXIS}>{target.label}</text>
              </g>
            )}
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={8} y2={H - bottom} stroke="var(--border-strong)" />}
            {(hover !== null ? main : main.slice(0, 1)).map((s, i) => {
              const j = hover ?? s.points.length - 1
              const v = stacked ? stacked[i][j][1] : s.points[j]?.y ?? 0
              return <circle key={s.name} cx={x(j)} cy={y(v)} r="4" fill={seriesColor(i)} stroke="var(--bg)" strokeWidth="2" />
            })}
          </svg>
        )}
        {hover !== null && W > 0 && <ChartTip x={x(hover)} y={H / 2} width={W} title={shortLabel(xs[hover])} rows={tipRows} />}
        {hover === null && last && main.length === 1 && W > 0 && (
          <span className="num pointer-events-none absolute right-2 text-xs font-medium" style={{ top: Math.max(0, y(last.y) - 22) }}>{fmt(last.y, format)}</span>
        )}
      </div>
      <SrTable caption={label} columns={['Date', ...series.map((s) => s.name)]} rows={xs.map((xv, i) => [shortLabel(xv), ...series.map((s) => fmt(s.points[i]?.y ?? 0, format))])} />
    </div>
  )
}

// ─── Bars ───────────────────────────────────────────────────────────────────

export interface BarDatum {
  label: string
  // One value, or one per series when `series` is given (stacked).
  value: number | number[]
  href?: string
}

export interface BarProps {
  data: BarDatum[]
  // Names for stacked values. Omit for a single series.
  series?: string[]
  format?: NumFormat
  // Dim every bar but one: the latest period, the biggest, or an index.
  highlight?: 'last' | 'max' | number
  // Force a direction; by default bars run horizontal when a label is longer than 8 characters.
  orientation?: 'auto' | 'vertical' | 'horizontal'
  // A reference line (budget, limit). Bars past it turn the negative color.
  limit?: number
  max?: number
  height?: number
  minHeight?: number
  label: string
  className?: string
}

const sum = (v: number | number[]) => (Array.isArray(v) ? v.reduce((a, b) => a + b, 0) : v)

export function BarChart({ data, series, format, highlight, orientation = 'auto', limit, max, height, minHeight = 160, label, className }: BarProps) {
  const horizontal = orientation === 'horizontal' || (orientation === 'auto' && wantsHorizontal(data.map((d) => d.label)))
  const totals = data.map((d) => sum(d.value))
  const hiIdx = highlight === 'last' ? data.length - 1 : highlight === 'max' ? totals.indexOf(Math.max(...totals)) : typeof highlight === 'number' ? highlight : -1
  const legend = (series ?? []).map((s, i) => ({ label: s, color: seriesColor(i) }))
  const table = <SrTable caption={label} columns={['Item', ...(series ?? ['Value'])]} rows={data.map((d) => [d.label, ...(Array.isArray(d.value) ? d.value : [d.value]).map((v) => fmt(v, format))])} />
  const summary = `${label}: ${data.slice(0, 6).map((d) => `${d.label} ${fmt(sum(d.value), format)}`).join(', ')}${data.length > 6 ? `, and ${data.length - 6} more` : ''}`
  if (horizontal) return <HBars {...{ data, series, format, limit, max, label, className, hiIdx, legend, table, summary, totals }} />
  return <VBars {...{ data, series, format, limit, max, height, minHeight, label, className, hiIdx, legend, table, summary, totals }} />
}

interface BarInner extends Omit<BarProps, 'highlight' | 'orientation'> {
  hiIdx: number
  legend: Array<{ label: string; color: string }>
  table: React.ReactNode
  summary: string
  totals: number[]
}

function segColor(series: string[] | undefined, i: number, over: boolean) {
  if (over) return 'var(--negative)'
  return series ? seriesColor(i) : 'var(--accent-1)'
}

function HBars({ data, series, format, limit, max, className, hiIdx, legend, table, summary, totals }: BarInner) {
  const draw = useEnter()
  const top = Math.max(max ?? 0, limit ?? 0, ...totals, 1)
  const Row = ({ d, i }: { d: BarDatum; i: number }) => {
    const vals = Array.isArray(d.value) ? d.value : [d.value]
    const over = limit !== undefined && totals[i] > limit
    const dim = hiIdx >= 0 && hiIdx !== i
    const inner = (
      <>
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="min-w-0 truncate" title={d.label}>{truncate(d.label)}</span>
          <span className="num shrink-0 font-medium">{fmt(totals[i], format)}</span>
        </div>
        <div className="relative mt-1 flex h-2 gap-[2px] overflow-hidden rounded-full bg-track" title={vals.length > 1 ? vals.map((v, k) => `${series?.[k]}: ${fmt(v, format)}`).join(' · ') : undefined}>
          {vals.map((v, k) => (
            <motion.span
              key={k}
              className="h-full origin-left first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(Math.max(0, v) / top) * 100}%`, background: segColor(series, k, over), opacity: dim ? 0.4 : 1 }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ ...draw, delay: Math.min(i * 0.04, 0.3) }}
            />
          ))}
          {limit !== undefined && <span aria-hidden className="absolute inset-y-0 w-0.5 bg-[var(--text-muted)]" style={{ left: `${(limit / top) * 100}%` }} />}
        </div>
      </>
    )
    return d.href ? <a href={d.href} className="block rounded-md p-1 -m-1 hover:bg-surface-2">{inner}</a> : <div>{inner}</div>
  }
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <Legend items={legend} />
      <ul role="img" aria-label={summary} className="space-y-2.5">
        {data.map((d, i) => <li key={d.label}><Row d={d} i={i} /></li>)}
      </ul>
      {table}
    </div>
  )
}

function VBars({ data, series, format, limit, max, height, minHeight = 160, label, className, hiIdx, legend, table, summary, totals }: BarInner) {
  const draw = useEnter()
  const [ref, size] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const ticks = niceTicks(0, Math.max(max ?? 0, limit ?? 0, ...totals, 1), 3)
  const tf = tickFormat(ticks, format)
  const left = Math.max(...ticks.map((t) => tf(t).length)) * 6.5 + 10
  const W = size.width
  const H = height ?? Math.max(minHeight, size.height)
  const bottom = 22
  const band = (W - left - 4) / Math.max(1, data.length)
  const bw = Math.max(2, Math.min(24, band * 0.62))
  const y = linear(0, ticks.at(-1)!, H - bottom, 8)
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor((W - left) / 44)))
  const cx = (i: number) => left + band * i + band / 2
  const columns = series ? series.map((_, k) => data.map((d) => (Array.isArray(d.value) ? d.value[k] ?? 0 : k === 0 ? d.value : 0))) : [totals]
  const stacks = stack(columns)
  // Rounded data-end, square at the baseline.
  const barPath = (x0: number, yTop: number, yBot: number, w: number, round: boolean) => {
    const h = Math.max(0, yBot - yTop)
    const r = round ? Math.min(4, w / 2, h) : 0
    return `M${x0},${yBot}V${yTop + r}Q${x0},${yTop} ${x0 + r},${yTop}H${x0 + w - r}Q${x0 + w},${yTop} ${x0 + w},${yTop + r}V${yBot}Z`
  }
  return (
    <div className={cn('flex min-h-0 w-full flex-col gap-2', height === undefined && 'h-full', className)}>
      <Legend items={legend} />
      <div ref={ref} className={cn('relative w-full', height === undefined && 'flex-1')} style={{ height, minHeight: height ?? minHeight }}>
        {W > 0 && (
          <svg width={W} height={H} role="img" aria-label={summary} className="absolute inset-0 overflow-visible" onPointerLeave={() => setHover(null)}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={W - 4} y1={y(t)} y2={y(t)} stroke="var(--track)" />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className={AXIS}>{tf(t)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const over = limit !== undefined && totals[i] > limit
              const dim = (hiIdx >= 0 && hiIdx !== i) || (hover !== null && hover !== i)
              return (
                <g key={d.label} onPointerEnter={() => setHover(i)}>
                  {d.href ? (
                    <a href={d.href} aria-label={`${d.label}: ${fmt(totals[i], format)}`}>
                      <rect x={left + band * i} y={8} width={band} height={H - bottom - 8} fill="transparent" className="cursor-pointer" />
                    </a>
                  ) : (
                    <rect x={left + band * i} y={8} width={band} height={H - bottom - 8} fill="transparent" />
                  )}
                  <motion.g className="pointer-events-none" style={{ originY: `${H - bottom}px`, opacity: dim ? 0.45 : 1 }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...draw, delay: Math.min(i * 0.012, 0.4) }}>
                    {stacks.map((s, k) => {
                      const [a, b] = s[i] ?? [0, 0]
                      if (b === a) return null
                      const isTop = k === stacks.length - 1 || stacks.slice(k + 1).every((t) => (t[i]?.[1] ?? 0) === (t[i]?.[0] ?? 0))
                      // 2px surface gap between stacked segments.
                      const gap = k > 0 ? 2 : 0
                      return <path key={k} d={barPath(cx(i) - bw / 2, y(b), y(a) - gap, bw, isTop)} fill={segColor(series, k, over)} />
                    })}
                  </motion.g>
                  {i % labelEvery === 0 && <text x={cx(i)} y={H - 4} textAnchor="middle" className={AXIS}>{shortLabel(d.label)}</text>}
                </g>
              )
            })}
            {limit !== undefined && <line x1={left} x2={W - 4} y1={y(limit)} y2={y(limit)} stroke="var(--text-muted)" />}
            {hiIdx >= 0 && hover === null && data[hiIdx] && <text x={cx(hiIdx)} y={y(totals[hiIdx]) - 6} textAnchor="middle" className="fill-[var(--text)] text-[11px] font-medium">{fmt(totals[hiIdx], format)}</text>}
          </svg>
        )}
        {hover !== null && W > 0 && (
          <ChartTip
            x={cx(hover)}
            y={Math.max(24, y(totals[hover]))}
            width={W}
            title={shortLabel(data[hover].label)}
            rows={series ? series.map((s, k) => ({ label: s, value: fmt((data[hover].value as number[])[k] ?? 0, format), color: seriesColor(k) })) : [{ label, value: fmt(totals[hover], format), color: 'var(--accent-1)' }]}
          />
        )}
      </div>
      {table}
    </div>
  )
}

// ─── Part to whole ──────────────────────────────────────────────────────────

export interface Part {
  label: string
  value: number
}

// One whole split into parts (≤ 6; the rest fold into "Other"). Thin = 8px, no text; tall = 28px with shares inside.
export function SegmentedBar({ parts, format, variant = 'tall', label, className }: { parts: Part[]; format?: NumFormat; variant?: 'thin' | 'tall'; label: string; className?: string }) {
  const draw = useEnter()
  const sorted = [...parts].sort((a, b) => b.value - a.value)
  const head = sorted.slice(0, 5)
  const rest = sorted.slice(5).reduce((a, p) => a + p.value, 0)
  const shown = rest > 0 ? [...head, { label: 'Other', value: rest }] : head
  const total = shown.reduce((a, p) => a + p.value, 0) || 1
  const pct = (v: number) => new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 }).format(v / total)
  return (
    <div className={cn('space-y-3', className)}>
      <div role="img" aria-label={`${label}: ${shown.map((p) => `${p.label} ${pct(p.value)}`).join(', ')}`} className={cn('flex w-full gap-[2px]', variant === 'tall' ? 'h-7' : 'h-2')}>
        {shown.map((p, i) => (
          <motion.div
            key={p.label}
            title={`${p.label}: ${fmt(p.value, format)} (${pct(p.value)})`}
            className={cn('flex min-w-0 origin-left items-center overflow-hidden', variant === 'tall' ? 'rounded-[4px] px-2' : 'first:rounded-l-full last:rounded-r-full')}
            style={{ width: `${(p.value / total) * 100}%`, background: p.label === 'Other' ? 'var(--text-muted)' : seriesColor(i) }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ ...draw, delay: i * 0.05 }}
          >
            {variant === 'tall' && p.value / total >= 0.09 && <span className="num truncate text-[11px] font-semibold text-[#0b0b0f]">{pct(p.value)}</span>}
          </motion.div>
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
        {shown.map((p, i) => (
          <li key={p.label} className="flex min-w-0 items-center gap-2">
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.label === 'Other' ? 'var(--text-muted)' : seriesColor(i) }} />
            <span className="min-w-0 flex-1 truncate">{p.label}</span>
            <span className="num shrink-0 text-muted">{fmt(p.value, format)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── Progress figures ───────────────────────────────────────────────────────

export interface GaugeProps {
  value: number
  max: number
  label: string
  format?: NumFormat
  // 'down': high is bad (spend vs budget). 'up': low is bad (attainment, health score).
  goodWhen?: 'up' | 'down'
  warn?: number
  bad?: number
  // Override the computed tone.
  tone?: Tone
  caption?: string
  className?: string
}

// Half-ring gauge with the number in the middle. Color carries severity; the caption says it in words.
export function Gauge({ value, max, label, format, goodWhen = 'up', warn, bad, tone, caption, className }: GaugeProps) {
  const draw = useEnter()
  const t = tone ?? severity(value, max, { goodWhen, warn, bad })
  const f = Math.max(0, Math.min(1, max > 0 ? value / max : 0))
  const R = 80
  const C = Math.PI * R
  return (
    <div className={cn('flex flex-col items-center', className)}>
      <svg viewBox="0 0 200 112" className="w-full max-w-56" role="img" aria-label={`${label}: ${fmt(value, format)} of ${fmt(max, format)}${caption ? `, ${caption}` : ''}`}>
        <path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="var(--track)" strokeWidth="14" strokeLinecap="round" />
        <motion.path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke={TONE_COLOR[t]} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${C} ${C}`} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - f) }} transition={draw} />
        <text x="100" y="86" textAnchor="middle" className="fill-[var(--text)] text-[26px] font-semibold">{fmt(value, format)}</text>
        <text x="100" y="106" textAnchor="middle" className={AXIS}>of {fmt(max, format)}</text>
      </svg>
      <p className="-mt-1 text-xs text-muted">{label}</p>
      {caption && <p className={cn('mt-0.5 text-xs font-medium', TONE_TEXT[t === 'neutral' ? 'neutral' : t])}>{caption}</p>}
    </div>
  )
}

// A small full ring with the percent inside.
export function Ring({ value, max = 100, label, tone, size = 72, className }: { value: number; max?: number; label: string; tone?: Tone; size?: number; className?: string }) {
  const draw = useEnter()
  const f = Math.max(0, Math.min(1, max > 0 ? value / max : 0))
  const R = 15.5
  const C = 2 * Math.PI * R
  const pct = Math.round(f * 100)
  return (
    <div className={cn('flex flex-col items-center gap-1.5', className)}>
      <svg viewBox="0 0 40 40" width={size} height={size} role="img" aria-label={`${label}: ${pct}%`}>
        <circle cx="20" cy="20" r={R} fill="none" stroke="var(--track)" strokeWidth="4" />
        <motion.circle cx="20" cy="20" r={R} fill="none" stroke={TONE_COLOR[tone ?? 'neutral']} strokeWidth="4" strokeLinecap="round" transform="rotate(-90 20 20)" strokeDasharray={`${C} ${C}`} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - f) }} transition={draw} />
        <text x="20" y="20" dy="0.35em" textAnchor="middle" className="fill-[var(--text)] text-[9px] font-semibold">{pct}%</text>
      </svg>
      <span className="max-w-24 truncate text-center text-xs text-muted" title={label}>{label}</span>
    </div>
  )
}

// A labeled bar against a max. The fill carries severity.
export function Meter({ value, max, label, format, goodWhen = 'down', warn, bad, tone, detail, href, className }: { value: number; max: number; label: string; format?: NumFormat; goodWhen?: 'up' | 'down'; warn?: number; bad?: number; tone?: Tone; detail?: string; href?: string; className?: string }) {
  const t = tone ?? severity(value, max, { goodWhen, warn, bad })
  const f = Math.max(0, Math.min(1, max > 0 ? value / max : 0))
  const inner = (
    <>
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="min-w-0 truncate">{label}</span>
        <span className="num shrink-0"><span className="font-medium">{fmt(value, format)}</span><span className="text-muted"> / {fmt(max, format)}</span></span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-track" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className="grow-x h-full origin-left rounded-full" style={{ width: `${f * 100}%`, background: TONE_COLOR[t] }} />
      </div>
      {detail && <p className={cn('mt-1 text-xs', t === 'neutral' ? 'text-muted' : TONE_TEXT[t])}>{detail}</p>}
    </>
  )
  return href ? <a href={href} className={cn('-m-1 block rounded-md p-1 hover:bg-surface-2', className)}>{inner}</a> : <div className={className}>{inner}</div>
}

// ─── Flow ───────────────────────────────────────────────────────────────────

// Stages in order (pipeline, onboarding, signup). Bars shrink with the count; the step rate sits between.
export function Funnel({ stages, format, label, className }: { stages: Array<{ label: string; value: number; href?: string }>; format?: NumFormat; label: string; className?: string }) {
  const draw = useEnter()
  const top = Math.max(1, ...stages.map((s) => s.value))
  const pct = (a: number, b: number) => (b > 0 ? new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 }).format(a / b) : '–')
  const first = stages[0]?.value ?? 0
  const last = stages.at(-1)?.value ?? 0
  return (
    <div className={cn('space-y-1', className)} role="img" aria-label={`${label}: ${stages.map((s) => `${s.label} ${fmt(s.value, format)}`).join(', ')}; ${pct(last, first)} make it through`}>
      {stages.map((s, i) => {
        const row = (
          <div className="grid grid-cols-[minmax(0,8rem)_1fr_3.5rem_2.5rem] items-center gap-3 py-0.5">
            <span className="truncate text-[13px]" title={s.label}>{s.label}</span>
            <div className="h-5 rounded-[4px] bg-track">
              <motion.div className="h-full origin-left rounded-[4px]" style={{ width: `${(s.value / top) * 100}%`, background: 'var(--accent-1)', opacity: 1 - i * (0.5 / Math.max(1, stages.length)) }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ ...draw, delay: i * 0.06 }} />
            </div>
            <span className="num text-right text-[13px] font-medium">{fmt(s.value, format)}</span>
            <span className="num text-right text-[11px] text-muted" title={i > 0 ? `${pct(s.value, stages[i - 1].value)} of ${stages[i - 1].label}` : undefined}>{i > 0 ? pct(s.value, stages[i - 1].value) : ''}</span>
          </div>
        )
        return <div key={s.label}>{s.href ? <a href={s.href} className="-mx-1 block rounded-md px-1 hover:bg-surface-2">{row}</a> : row}</div>
      })}
      <p className="pt-1 text-right text-[11px] text-muted">Step rate on the right · {pct(last, first)} make it through</p>
    </div>
  )
}

// ─── Relationship ───────────────────────────────────────────────────────────

export interface ScatterPoint {
  label: string
  x: number
  y: number
  group?: string
  href?: string
}

// Two measures per item (size vs health, amount vs days in stage). Nearest-point hover, so small dots are easy to hit.
export function Scatter({ points, xLabel, yLabel, xFormat, yFormat, height, minHeight = 180, label, className }: { points: ScatterPoint[]; xLabel: string; yLabel: string; xFormat?: NumFormat; yFormat?: NumFormat; height?: number; minHeight?: number; label: string; className?: string }) {
  const [ref, size] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const groups = useMemo(() => [...new Set(points.map((p) => p.group ?? ''))], [points])
  const xt = niceTicks(...domain(points.map((p) => p.x)), 4)
  const yt = niceTicks(...domain(points.map((p) => p.y)), 3)
  const xf = tickFormat(xt, xFormat)
  const yf = tickFormat(yt, yFormat)
  const left = Math.max(...yt.map((t) => yf(t).length)) * 6.5 + 10
  const W = size.width
  const H = height ?? Math.max(minHeight, size.height)
  const bottom = 34
  const x = linear(xt[0], xt.at(-1)!, left, W - 10)
  const y = linear(yt[0], yt.at(-1)!, H - bottom, 10)
  const color = (p: ScatterPoint) => seriesColor(Math.max(0, groups.indexOf(p.group ?? '')))
  return (
    <div className={cn('flex min-h-0 w-full flex-col gap-2', height === undefined && 'h-full', className)}>
      <Legend items={groups.filter(Boolean).map((g, i) => ({ label: g, color: seriesColor(i) }))} />
      <div ref={ref} className={cn('relative w-full touch-none', height === undefined && 'flex-1')} style={{ height, minHeight: height ?? minHeight }}>
        {W > 0 && (
          <svg
            width={W}
            height={H}
            role="img"
            aria-label={`${label}: ${points.length} items, ${yLabel} by ${xLabel}`}
            className="absolute inset-0 overflow-visible"
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              const mx = e.clientX - r.left
              const my = e.clientY - r.top
              let best = -1
              let bd = 32 * 32
              points.forEach((p, i) => {
                const dd = (x(p.x) - mx) ** 2 + (y(p.y) - my) ** 2
                if (dd < bd) { bd = dd; best = i }
              })
              setHover(best >= 0 ? best : null)
            }}
            onPointerLeave={() => setHover(null)}
          >
            {yt.map((t) => (
              <g key={t}>
                <line x1={left} x2={W - 10} y1={y(t)} y2={y(t)} stroke="var(--track)" />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className={AXIS}>{yf(t)}</text>
              </g>
            ))}
            {xt.map((t) => <text key={t} x={x(t)} y={H - bottom + 16} textAnchor="middle" className={AXIS}>{xf(t)}</text>)}
            <text x={W - 10} y={H - 2} textAnchor="end" className={AXIS}>{xLabel} →</text>
            <text x={left} y={2} dy="0.7em" className={AXIS}>↑ {yLabel}</text>
            {points.map((p, i) => <circle key={`${p.label}-${i}`} cx={x(p.x)} cy={y(p.y)} r={hover === i ? 6 : 4.5} fill={color(p)} stroke="var(--bg)" strokeWidth="2" opacity={hover === null || hover === i ? 1 : 0.4} />)}
          </svg>
        )}
        {hover !== null && W > 0 && (
          <ChartTip x={x(points[hover].x)} y={y(points[hover].y)} width={W} title={points[hover].label} rows={[{ label: xLabel, value: fmt(points[hover].x, xFormat) }, { label: yLabel, value: fmt(points[hover].y, yFormat) }]} />
        )}
      </div>
      <SrTable caption={label} columns={['Item', xLabel, yLabel]} rows={points.map((p) => [p.label, fmt(p.x, xFormat), fmt(p.y, yFormat)])} />
    </div>
  )
}
