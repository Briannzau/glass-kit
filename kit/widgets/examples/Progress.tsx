'use client'

// Progress toward targets: rings, pills or bars.
import { motion } from 'motion/react'
import { useEnter } from '../../components/theme/ThemeProvider'
import { cn } from '../../lib/cn'
import type { WidgetProps } from '../registry'
import WidgetCard, { Empty } from '../WidgetCard'
import { define, formatter, type ExampleOptions } from './shared'

export interface ProgressItem {
  label: string
  value: number
  target: number
  // "on pace for Dec 3", "2 left".
  detail?: string
}

export interface ProgressData {
  items: ProgressItem[]
  format?: Intl.NumberFormatOptions
}

const pctOf = (it: ProgressItem) => (it.target > 0 ? Math.max(0, Math.min(100, Math.round((it.value / it.target) * 100))) : 0)

function Ring({ pct, label, i }: { pct: number; label: string; i: number }) {
  const draw = useEnter(i * 0.08)
  const C = 2 * Math.PI * 15.5
  return (
    <svg viewBox="0 0 36 36" className="aspect-square w-full -rotate-90" role="img" aria-label={`${label}: ${pct}%`}>
      <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--track)" strokeWidth="3" />
      <motion.circle cx="18" cy="18" r="15.5" fill="none" stroke={`var(--chart-${(i % 6) + 1})`} strokeWidth="3" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct / 100) }} transition={draw} />
    </svg>
  )
}

function ProgressWidget({ instance, title, data, menu }: WidgetProps<ProgressData>) {
  const format = formatter(data.format)
  if (data.items.length === 0) return <WidgetCard title={title} menu={menu}><Empty>No targets yet</Empty></WidgetCard>
  const v = instance.variant
  return (
    <WidgetCard title={title} menu={menu} bodyClassName={v === 'rings' ? 'flex min-h-0 items-center overflow-y-auto pt-0' : 'overflow-y-auto pt-0'}>
      {v === 'rings' && (
        <ul className="grid w-full grid-cols-3 gap-2">
          {data.items.slice(0, 6).map((it, i) => (
            <li key={it.label} className="flex flex-col items-center gap-1 text-center">
              <span className="relative w-full max-w-24">
                <Ring pct={pctOf(it)} label={it.label} i={i} />
                <span className="num absolute inset-0 flex items-center justify-center text-base font-semibold">{pctOf(it)}%</span>
              </span>
              <span className="mt-1 text-[12px] leading-tight">{it.label}</span>
              {it.detail && <span className="text-[11px] text-muted">{it.detail}</span>}
            </li>
          ))}
        </ul>
      )}
      {v === 'pills' && (
        <ul className="flex flex-wrap gap-2">
          {data.items.map((it) => (
            <li key={it.label} className={cn('flex min-h-11 items-center gap-2 rounded-full border px-3 text-[12px]', pctOf(it) >= 100 ? 'border-positive/50 text-positive' : 'border-border')}>
              <span>{it.label}</span>
              <span className="num font-semibold">{pctOf(it)}%</span>
            </li>
          ))}
        </ul>
      )}
      {v === 'bars' && (
        <ul className="space-y-3">
          {data.items.map((it, i) => (
            <li key={it.label}>
              <div className="flex justify-between gap-2 text-[13px]">
                <span className="truncate">{it.label}</span>
                <span className="num shrink-0 text-muted">{format(it.value)} / {format(it.target)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-track" role="img" aria-label={`${it.label}: ${pctOf(it)}%`}>
                <div className="grow-x h-full origin-left rounded-full" style={{ width: `${pctOf(it)}%`, background: `var(--chart-${(i % 6) + 1})` }} />
              </div>
              {it.detail && <p className="mt-0.5 text-[11px] text-muted">{it.detail}</p>}
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}

export const progressWidget = (opts: ExampleOptions<ProgressData>) =>
  define(opts, { description: 'Progress toward a few targets.', category: 'Metrics', defaultSize: { cols: 4, rows: 2 }, variants: [{ id: 'rings', label: 'Rings' }, { id: 'pills', label: 'Pills' }, { id: 'bars', label: 'Bars' }] }, ProgressWidget)
