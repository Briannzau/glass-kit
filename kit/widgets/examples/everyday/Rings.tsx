'use client'

// Up to three nested rings: how full each daily goal is.
import { motion } from 'motion/react'
import { useId } from 'react'
import { useEnter } from '../../../components/theme/ThemeProvider'
import { cn } from '../../../lib/cn'
import type { WidgetProps } from '../../registry'
import WidgetCard, { Empty } from '../../WidgetCard'
import { define, formatter, type ExampleOptions } from '../shared'

export interface RingsData {
  rings: Array<{ label: string; value: number; target: number; unit: string }>
}

const WIDTH = 13

function Ring({ i, share }: { i: number; share: number }) {
  const id = useId()
  const draw = useEnter(0.1 + i * 0.12)
  const r = 58 - i * 17
  const length = 2 * Math.PI * r
  const color = `var(--accent-${i + 1})`
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} />
          <stop offset="1" stopColor={`color-mix(in oklab, ${color} 60%, #fff)`} />
        </linearGradient>
      </defs>
      <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeOpacity="0.18" strokeWidth={WIDTH} />
      <motion.circle cx="70" cy="70" r={r} fill="none" stroke={`url(#${id})`} strokeWidth={WIDTH} strokeLinecap="round" strokeDasharray={length} initial={{ strokeDashoffset: length }} animate={{ strokeDashoffset: length * (1 - Math.min(1, share)) }} transition={draw} />
    </g>
  )
}

function RingsWidget({ instance, title, data, menu }: WidgetProps<RingsData>) {
  const rings = data.rings.slice(0, 3)
  const format = formatter()
  if (rings.length === 0) return <WidgetCard title={title} menu={menu}><Empty>No goals yet</Empty></WidgetCard>
  return (
    <WidgetCard title={title} menu={menu} bodyClassName="@container pt-0">
      <div className={cn('flex h-full items-center gap-3', instance.rows < 1.5 ? 'justify-start gap-4' : 'flex-col justify-between @sm:flex-row @sm:justify-center @sm:gap-8')}>
        <svg viewBox="0 0 140 140" className={cn('-rotate-90', instance.rows < 1.5 ? 'h-full w-auto shrink-0' : 'min-h-0 w-full max-w-44 flex-1 @sm:h-full @sm:max-w-[45%] @sm:flex-none')} role="img" aria-label={rings.map((r) => `${r.label}: ${format(r.value)} of ${format(r.target)} ${r.unit}`).join(', ')}>
          {rings.map((r, i) => <Ring key={r.label} i={i} share={r.target > 0 ? r.value / r.target : 0} />)}
        </svg>
        <ul className={cn('flex justify-between', instance.rows < 1.5 ? 'min-w-0 flex-1 flex-col gap-0 [&>li]:flex [&>li]:justify-between' : 'w-full gap-2 @sm:w-auto @sm:flex-col @max-[13rem]:flex-col')}>
          {rings.map((r, i) => (
            <li key={r.label} className="min-w-0 @max-[13rem]:flex @max-[13rem]:justify-between">
              <span className="flex items-center gap-1.5 text-xs text-muted"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--accent-${i + 1})` }} />{r.label}</span>
              <span className="num text-[13px] font-semibold">{format(r.value)}<span className="text-xs font-normal text-muted"> {r.unit}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </WidgetCard>
  )
}

export const ringsWidget = (opts: ExampleOptions<RingsData>) =>
  define(opts, { description: 'Three daily goals as nested rings.', category: 'Everyday', defaultSize: { cols: 3, rows: 2 }, variants: [{ id: 'rings', label: 'Rings' }] }, RingsWidget)
