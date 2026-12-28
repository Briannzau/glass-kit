'use client'

// One night as a smooth ribbon that dips from awake to deep.
import { useId } from 'react'
import type { WidgetProps } from '../../registry'
import WidgetCard, { Empty } from '../../WidgetCard'
import { define, type ExampleOptions } from '../shared'

export type SleepStage = 'awake' | 'dream' | 'light' | 'deep'

export interface SleepData {
  // Shown as is: "10:48 PM".
  from: string
  to: string
  // In order, with minutes in each.
  stages: Array<{ stage: SleepStage; minutes: number }>
}

const ROWS: SleepStage[] = ['awake', 'dream', 'light', 'deep']
const COLOR: Record<SleepStage, string> = { awake: 'var(--chart-3)', dream: 'var(--chart-2)', light: 'var(--chart-1)', deep: 'color-mix(in oklab, var(--chart-1) 60%, var(--chart-2))' }
const NAME: Record<SleepStage, string> = { awake: 'Awake', dream: 'Dream', light: 'Light', deep: 'Deep' }
const span = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`)

function SleepWidget({ title, data, menu }: WidgetProps<SleepData>) {
  const id = useId()
  const total = data.stages.reduce((s, x) => s + x.minutes, 0)
  if (!total) return <WidgetCard title={title} menu={menu}><Empty>No sleep recorded</Empty></WidgetCard>
  const minutes = (stage: SleepStage) => data.stages.filter((s) => s.stage === stage).reduce((s, x) => s + x.minutes, 0)
  const asleep = total - minutes('awake')
  const [W, ROW, BAR] = [600, 40, 16]
  const starts = data.stages.map((_, i) => data.stages.slice(0, i).reduce((s, x) => s + x.minutes, 0))
  const blocks = data.stages.map((s, i) => ({ stage: s.stage, x: (starts[i] / total) * W, w: (s.minutes / total) * W, y: ROWS.indexOf(s.stage) * ROW + 12 }))
  return (
    <WidgetCard title={title} menu={menu} action={<span className="num text-xs text-muted">{data.from} to {data.to}</span>} bodyClassName="flex flex-col gap-2 pt-0">
      <p><span className="num text-3xl font-semibold tracking-tight">{span(asleep)}</span> <span className="text-xs text-muted">asleep</span></p>
      <svg viewBox={`0 0 ${W} 160`} preserveAspectRatio="none" className="min-h-32 w-full flex-1 lg:min-h-0" role="img" aria-label={ROWS.map((s) => `${NAME[s]} ${span(minutes(s))}`).join(', ')}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="160" gradientUnits="userSpaceOnUse">
            {ROWS.map((s, i) => <stop key={s} offset={(i * ROW + 20) / 160} stopColor={COLOR[s]} />)}
          </linearGradient>
        </defs>
        {blocks.slice(1).map((b, i) => <line key={b.x} x1={b.x} x2={b.x} y1={blocks[i].y + BAR / 2} y2={b.y + BAR / 2} stroke={`url(#${id})`} strokeWidth="2" strokeOpacity="0.6" vectorEffect="non-scaling-stroke" />)}
        {blocks.map((b) => <rect key={b.x} x={b.x} y={b.y} width={b.w} height={BAR} rx="6" fill={`url(#${id})`} />)}
      </svg>
      <ul className="flex justify-between gap-2">
        {ROWS.map((s) => (
          <li key={s}>
            <span className="flex items-center gap-1.5 text-xs text-muted"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: COLOR[s] }} />{NAME[s]}</span>
            <span className="num text-[13px] font-medium">{span(minutes(s))}</span>
          </li>
        ))}
      </ul>
    </WidgetCard>
  )
}

export const sleepWidget = (opts: ExampleOptions<SleepData>) =>
  define(opts, { description: 'Last night, stage by stage.', category: 'Everyday', defaultSize: { cols: 5, rows: 2 }, variants: [{ id: 'stages', label: 'Stages' }] }, SleepWidget)
