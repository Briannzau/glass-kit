'use client'

// Hand-rolled SVG charts. Colors are theme variables; motion follows the theme (useEnter).
// Every chart is role="img" with a text summary, so screen readers get the point, not the pixels.
import { motion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import { useEnter } from '../../components/theme/ThemeProvider'
import { cn } from '../../lib/cn'

export interface Point {
  // ISO date (YYYY-MM-DD) or any label.
  date: string
  value: number
}

export interface Slice {
  label: string
  value: number
}

export type Format = (n: number) => string

// Default number format: 1,234 / 12.3k / 1.2M.
export const compact: Format = (n) => new Intl.NumberFormat('en-US', { notation: Math.abs(n) >= 10000 ? 'compact' : 'standard', maximumFractionDigits: Math.abs(n) >= 10000 ? 1 : 0 }).format(n)

const isIso = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)
export const shortDate = (s: string) => (isIso(s) ? new Date(`${s}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : s)

function linePath(values: number[], w: number, h: number, pad = 2, max = Math.max(1, ...values), min = Math.min(0, ...values)) {
  const span = max - min || 1
  return values.map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, values.length - 1)) * (w - pad * 2) + pad).toFixed(1)},${(h - pad - ((v - min) / span) * (h - pad * 2)).toFixed(1)}`).join('')
}

const runningTotal = (pts: Point[]) => pts.reduce<number[]>((acc, p) => [...acc, (acc.at(-1) ?? 0) + p.value], [])

type Tone = 'accent' | 'positive' | 'negative' | 'warning'

// Draw-in: a clip rect grows left to right. (pathLength animation breaks with
// vector-effect="non-scaling-stroke" in Chromium: the stroke renders as dashes.)
function Reveal({ id, w, h, draw }: { id: string; w: number; h: number; draw: ReturnType<typeof useEnter> }) {
  return (
    <clipPath id={id}>
      <motion.rect x={-10} y={-10} height={h + 20} initial={{ width: 0 }} animate={{ width: w + 20 }} transition={draw} />
    </clipPath>
  )
}

export function Sparkline({ values, tone = 'accent', className, label }: { values: number[]; tone?: Tone; className?: string; label: string }) {
  const draw = useEnter()
  const id = useId()
  if (values.length < 2) return null
  const W = 120
  const H = 36
  const d = linePath(values, W, H)
  const color = tone === 'accent' ? 'var(--accent-1)' : `var(--${tone})`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={cn('w-full overflow-visible', className ?? 'h-9')} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}-f`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <Reveal id={`${id}-r`} w={W} h={H} draw={draw} />
      </defs>
      <g clipPath={`url(#${id}-r)`}>
        <path d={`${d}L${W - 2},${H}L2,${H}Z`} fill={`url(#${id}-f)`} />
        <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}

// Area over a range, with an optional dashed comparison and a limit line.
export function AreaChart({ points, compare, limit, height = 'h-40', format = compact, label = 'Total' }: { points: Point[]; compare?: Point[]; limit?: number; height?: string; format?: Format; label?: string }) {
  const draw = useEnter()
  const id = useId()
  const W = 600
  const H = 180
  const values = points.map((p) => p.value)
  const max = Math.max(1, ...values, ...(compare ?? []).map((p) => p.value), limit ?? 0) * 1.1
  const d = linePath(values, W, H, 4, max, 0)
  const total = values.reduce((a, b) => a + b, 0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={cn('w-full', height)} role="img" aria-label={`${label}: ${format(total)} from ${shortDate(points[0]?.date ?? '')} to ${shortDate(points.at(-1)?.date ?? '')}`}>
      <defs>
        <linearGradient id={`${id}-f`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--accent-1)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--accent-1)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-l`} x1="0" x2="1">
          <stop offset="0" stopColor="var(--accent-1)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
        <Reveal id={`${id}-r`} w={W} h={H} draw={draw} />
      </defs>
      {[0.33, 0.66].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--track)" vectorEffect="non-scaling-stroke" />)}
      {compare && compare.length > 1 && <path d={linePath(compare.map((p) => p.value), W, H, 4, max, 0)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 5" strokeWidth="1.5" opacity="0.6" vectorEffect="non-scaling-stroke" />}
      {limit ? <line x1="0" x2={W} y1={H - 4 - (limit / max) * (H - 8)} y2={H - 4 - (limit / max) * (H - 8)} stroke="var(--negative)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" /> : null}
      <g clipPath={`url(#${id}-r)`}>
        <path d={`${d}L${W - 4},${H}L4,${H}Z`} fill={`url(#${id}-f)`} />
        <path d={d} fill="none" stroke={`url(#${id}-l)`} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}

// One bar per point. Bars over `limit` turn --negative; the latest is --accent-2.
export function Bars({ points, limit, height = 'h-40', format = compact, label = 'Values' }: { points: Point[]; limit?: number; height?: string; format?: Format; label?: string }) {
  const draw = useEnter()
  const max = Math.max(1, ...points.map((p) => p.value), limit ?? 0) * 1.08
  const over = limit ? points.filter((p) => p.value > limit).length : 0
  return (
    <div className={cn('flex items-end justify-around gap-[2px]', height)} role="img" aria-label={`${label} for ${points.length} periods${limit ? `, ${over} over the ${format(limit)} limit` : ''}`}>
      {points.map((p, i) => {
        const overLimit = !!limit && p.value > limit
        return (
          <motion.div
            key={p.date}
            title={`${shortDate(p.date)}: ${format(p.value)}`}
            className={cn('min-w-0 max-w-6 flex-1 origin-bottom rounded-t-[4px]', overLimit ? 'bg-negative' : i === points.length - 1 ? 'bg-accent-2' : 'bg-accent-1')}
            style={{ height: `${Math.max(2, (p.value / max) * 100)}%`, opacity: overLimit || i === points.length - 1 ? 1 : 0.75 }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ ...draw, delay: Math.min(i * 0.012, 0.4) }}
          />
        )
      })}
    </div>
  )
}

// A big running total that follows the crosshair as you scrub.
// `compact` (one-row tiles): smaller number, label beside it, so the line keeps room to draw.
export function LineHero({ points, compare, label, format = compact, compact: small = false }: { points: Point[]; compare?: Point[]; label: string; format?: Format; compact?: boolean }) {
  const draw = useEnter()
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const W = 600
  const H = 170
  const cumulative = useMemo(() => runningTotal(points), [points])
  const compareCum = useMemo(() => (compare ? runningTotal(compare) : null), [compare])
  const max = Math.max(1, ...cumulative, ...(compareCum ?? [])) * 1.08
  const d = linePath(cumulative, W, H, 4, max, 0)
  const i = hover ?? cumulative.length - 1
  const x = (i / Math.max(1, cumulative.length - 1)) * (W - 8) + 4
  const y = H - 4 - ((cumulative[i] ?? 0) / max) * (H - 8)
  const then = compareCum?.[Math.min(i, (compareCum?.length ?? 1) - 1)] ?? null
  const delta = then !== null ? (cumulative[i] ?? 0) - then : null

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className={cn('num font-semibold tracking-tight', small ? 'text-xl' : 'text-3xl md:text-4xl')}>{format(cumulative[i] ?? 0)}</span>
        {delta !== null && (
          <span className={cn('num text-[13px]', delta >= 0 ? 'text-positive' : 'text-negative')}>
            {delta >= 0 ? '+' : '−'}{format(Math.abs(delta))} vs last period
          </span>
        )}
      </div>
      <p className={cn('text-xs text-muted', small && 'sr-only')}>{hover === null ? label : `Through ${shortDate(points[i]?.date ?? '')}`}</p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="mt-2 min-h-32 w-full flex-1 touch-none lg:min-h-10"
        role="img"
        aria-label={`${label}: ${format(cumulative.at(-1) ?? 0)}${delta !== null && hover === null ? `, ${delta >= 0 ? 'up' : 'down'} ${format(Math.abs(delta))} from last period` : ''}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const frac = (e.clientX - r.left) / r.width
          setHover(Math.max(0, Math.min(cumulative.length - 1, Math.round(frac * (cumulative.length - 1)))))
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={`${id}-l`} x1="0" x2="1">
            <stop offset="0" stopColor="var(--accent-1)" />
            <stop offset="1" stopColor="var(--accent-2)" />
          </linearGradient>
          <linearGradient id={`${id}-f`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--accent-1)" stopOpacity="0.25" />
            <stop offset="1" stopColor="var(--accent-1)" stopOpacity="0" />
          </linearGradient>
          <Reveal id={`${id}-r`} w={W} h={H} draw={draw} />
        </defs>
        {compareCum && <path d={linePath(compareCum, W, H, 4, max, 0)} fill="none" stroke="var(--text-muted)" strokeDasharray="3 5" strokeWidth="1.5" opacity="0.55" vectorEffect="non-scaling-stroke" />}
        <g clipPath={`url(#${id}-r)`}>
          <path d={`${d}L${W - 4},${H}L4,${H}Z`} fill={`url(#${id}-f)`} />
          <path d={d} fill="none" stroke={`url(#${id}-l)`} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </g>
        {hover !== null && <line x1={x} x2={x} y1="0" y2={H} stroke="var(--border-strong)" vectorEffect="non-scaling-stroke" />}
        <circle cx={x} cy={y} r="4" fill="var(--accent-1)" stroke="var(--bg)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

export function Donut({ slices, total, format = compact, label = 'Share' }: { slices: Slice[]; total?: number; format?: Format; label?: string }) {
  const draw = useEnter()
  const sum = total ?? slices.reduce((s, x) => s + x.value, 0)
  const top = slices.slice(0, 5)
  const rest = sum - top.reduce((s, x) => s + x.value, 0)
  const parts = rest > 0.5 ? [...top, { label: 'Other', value: rest }] : top
  const R = 42
  const C = 2 * Math.PI * R
  const lengths = parts.map((p) => (sum > 0 ? (p.value / sum) * C : 0))
  const offsets = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <div className="flex h-full min-h-0 items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0 -rotate-90 md:h-32 md:w-32" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${format(p.value)}`).join(', ')}`}>
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--track)" strokeWidth="12" />
        {parts.map((p, i) => (
          <motion.circle
            key={p.label}
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={`var(--chart-${(i % 6) + 1})`}
            strokeWidth="12"
            strokeDasharray={`${Math.max(0, lengths[i] - 1.5)} ${C}`}
            initial={{ strokeDashoffset: -offsets[i] + lengths[i] }}
            animate={{ strokeDashoffset: -offsets[i] }}
            transition={{ ...draw, delay: i * 0.06 }}
          />
        ))}
      </svg>
      <ul className="min-w-0 flex-1 space-y-1.5">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2 text-[13px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 6) + 1})` }} />
            <span className="min-w-0 flex-1 truncate">{p.label}</span>
            <span className="num shrink-0 text-muted">{format(p.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function CategoryBars({ slices, compare, format = compact, label = 'Top items' }: { slices: Slice[]; compare?: Slice[]; format?: Format; label?: string }) {
  const top = slices.slice(0, 6)
  const max = Math.max(1, ...top.map((s) => s.value), ...(compare ?? []).map((s) => s.value))
  return (
    <ul className="space-y-2.5" role="img" aria-label={`${label}: ${top.map((s) => `${s.label} ${format(s.value)}`).join(', ')}`}>
      {top.map((s, i) => {
        const prev = compare?.find((c) => c.label === s.label)?.value
        return (
          <li key={s.label}>
            <div className="flex justify-between gap-2 text-[13px]">
              <span className="truncate">{s.label}</span>
              <span className="num shrink-0">{format(s.value)}</span>
            </div>
            <div className="relative mt-1 h-1.5 rounded-full bg-track">
              <div className="grow-x h-full origin-left rounded-full" style={{ width: `${(s.value / max) * 100}%`, background: `var(--chart-${(i % 6) + 1})` }} />
              {prev !== undefined && <span className="absolute -top-0.5 h-2.5 w-0.5 rounded-full" style={{ left: `${(prev / max) * 100}%`, background: 'var(--text-muted)' }} title={`Last period ${format(prev)}`} />}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

// Calendar heatmap, a column per week (Monday first). Days over `limit` turn --negative.
export function Heatmap({ points, limit, format = compact, label = 'Daily activity' }: { points: Point[]; limit?: number; format?: Format; label?: string }) {
  const max = Math.max(1, ...points.map((p) => p.value))
  const firstDow = points[0] && isIso(points[0].date) ? (new Date(`${points[0].date}T12:00:00Z`).getUTCDay() + 6) % 7 : 0
  const cells: Array<Point | null> = [...Array(firstDow).fill(null), ...points]
  const weeks: Array<Array<Point | null>> = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  const over = limit ? points.filter((p) => p.value > limit).length : 0
  return (
    <div role="img" aria-label={`${label} for ${points.length} days${limit ? `, ${over} over the ${format(limit)} limit` : ''}`} className="flex gap-[3px] overflow-hidden">
      {weeks.map((week, wi) => (
        <div key={wi} className="flex min-w-0 flex-1 flex-col gap-[3px]">
          {Array.from({ length: 7 }, (_, di) => {
            const p = week[di]
            if (!p) return <span key={di} className="aspect-square rounded-[3px]" />
            const level = p.value === 0 ? 0.06 : 0.2 + 0.8 * Math.sqrt(p.value / max)
            return <span key={di} title={`${shortDate(p.date)}: ${format(p.value)}`} className="aspect-square rounded-[3px]" style={{ background: limit && p.value > limit ? 'var(--negative)' : `rgba(var(--accent-1-rgb), ${level.toFixed(2)})` }} />
          })}
        </div>
      ))}
    </div>
  )
}
