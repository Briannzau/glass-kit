'use client'

// A series over time as a scrub-able line, an area, or bars.
import { cn } from '../../lib/cn'
import { AreaChart, Bars, LineHero, type Point } from '../charts/Charts'
import type { WidgetProps } from '../registry'
import WidgetCard, { Empty } from '../WidgetCard'
import { define, formatter, type ExampleOptions } from './shared'

export interface ChartData {
  // What the numbers are: "Visitors, last 30 days".
  label: string
  points: Point[]
  // The same span one period earlier, drawn dashed.
  compare?: Point[]
  // A line the series shouldn't cross; bars over it turn --negative.
  limit?: number
  format?: Intl.NumberFormatOptions
  // Shown in the header, right side.
  range?: string
}

function ChartWidget({ instance, title, data, menu }: WidgetProps<ChartData>) {
  if (data.points.length < 2) return <WidgetCard title={title} menu={menu}><Empty>Not enough data yet</Empty></WidgetCard>
  const format = formatter(data.format)
  const action = data.range ? <span className="text-xs text-muted">{data.range}</span> : null
  // The chart takes whatever height the tile has left (it used to be a fixed 160px, which a
  // one-row tile clipped to nothing). Phones and tablets size tiles to content, so it keeps a floor there.
  const small = instance.rows === 1
  if (instance.variant === 'line') {
    return (
      <WidgetCard title={title} menu={menu} action={action} bodyClassName="flex min-h-0 flex-col pt-0">
        <LineHero points={data.points} compare={data.compare} label={data.label} format={format} compact={small} />
      </WidgetCard>
    )
  }
  const total = data.points.reduce((s, p) => s + p.value, 0)
  return (
    <WidgetCard title={title} menu={menu} action={action} bodyClassName="flex min-h-0 flex-col pt-0">
      <div className={small ? 'flex items-baseline gap-2' : undefined}>
        <p className={cn('num font-semibold tracking-tight', small ? 'text-xl' : 'text-2xl')}>{format(total)}</p>
        <p className="truncate text-xs text-muted">{data.label}</p>
      </div>
      <div className="mt-2 flex min-h-32 flex-1 flex-col justify-end lg:min-h-10">
        {instance.variant === 'bars' ? <Bars points={data.points} limit={data.limit} format={format} label={data.label} height="h-full" /> : <AreaChart points={data.points} compare={data.compare} limit={data.limit} format={format} label={data.label} height="h-full" />}
      </div>
    </WidgetCard>
  )
}

export function ChartSkeleton() {
  return (
    <div className="glass flex h-full flex-col gap-2 p-[var(--pad)]" aria-hidden>
      <span className="skeleton h-3 w-28 rounded" />
      <span className="skeleton h-8 w-36 rounded" />
      <span className="skeleton mt-auto h-32 w-full rounded" />
    </div>
  )
}

export const chartWidget = (opts: ExampleOptions<ChartData>) =>
  define(
    opts,
    {
      description: 'A series over time: line, area or bars.',
      category: 'Charts',
      defaultSize: { cols: 6, rows: 2 },
      variants: [
        { id: 'line', label: 'Line hero' },
        { id: 'area', label: 'Area' },
        { id: 'bars', label: 'Bars' },
      ],
    },
    ChartWidget,
    ChartSkeleton
  )
