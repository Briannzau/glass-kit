'use client'

// Widgets as data contracts. Each factory takes an id, a title and where the data comes from,
// and returns a WidgetDefinition for the grid. The contract is the data shape: an app maps its
// own records onto MetricData, TrendData, BreakdownData… and the widget picks the visual.
// The user can switch the visual from the "…" menu; the data never changes.
import type { WidgetProps } from '../widgets/registry'
import WidgetCard, { Empty } from '../widgets/WidgetCard'
import { define, type ExampleOptions } from '../widgets/examples/shared'
import { BarChart, Funnel, Gauge, Meter, Ring, Scatter, SegmentedBar, Stat, TrendChart, type BarDatum, type Part, type ScatterPoint, type Series, type StatProps } from './charts'
import { DeltaBadge } from './charts'
import { delta, severity, type GoodWhen, type NumFormat } from './scale'

// The number above a chart, on one line so the chart keeps its room.
function Headline({ label, value, previous, deltaLabel, goodWhen, format }: { label: string; value: number; previous?: number | null; deltaLabel?: string; goodWhen?: GoodWhen; format?: NumFormat }) {
  return (
    <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-2xl font-semibold tracking-tight">{typeof format === 'function' ? format(value) : new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1, ...format }).format(value)}</span>
      <DeltaBadge delta={delta(value, previous)} goodWhen={goodWhen} format={format} label={deltaLabel} />
      <span className="sr-only">{label}</span>
    </div>
  )
}

const body = 'flex min-h-0 flex-col pt-0'

// ─── Metric: one number that matters ────────────────────────────────────────

export type MetricData = Omit<StatProps, 'className' | 'size'> & {
  // For the gauge and ring variants: the number's ceiling (budget, quota, 100).
  max?: number
  caption?: string
}

function MetricWidget({ instance, title, data, menu }: WidgetProps<MetricData | null>) {
  if (!data) return <WidgetCard title={title} menu={menu}><Empty>No data yet</Empty></WidgetCard>
  if ((instance.variant === 'gauge' || instance.variant === 'ring') && data.max) {
    const goodWhen = data.goodWhen === 'down' ? 'down' : 'up'
    return (
      <WidgetCard title={title} href={data.href} menu={menu} bodyClassName="flex min-h-0 items-center justify-center pt-0">
        {instance.variant === 'gauge' ? (
          <Gauge value={data.value} max={data.max} label={data.label} format={data.format} goodWhen={goodWhen} caption={data.caption} />
        ) : (
          <Ring value={data.value} max={data.max} label={data.label} tone={severity(data.value, data.max, { goodWhen })} size={96} />
        )}
      </WidgetCard>
    )
  }
  return (
    <WidgetCard menu={menu} title={<span className="font-medium text-muted">{data.label}</span>} bodyClassName="flex min-h-0 flex-col justify-end pt-0">
      <Stat {...data} hideLabel trend={instance.variant === 'stat' ? undefined : data.trend} size={instance.rows >= 1.5 ? 'hero' : 'md'} trendPlacement={instance.rows >= 1.5 ? 'below' : 'compact'} />
    </WidgetCard>
  )
}

export const metricWidget = (opts: ExampleOptions<MetricData | null>) =>
  define(opts, { variants: [{ id: 'spark', label: 'Number + trend' }, { id: 'stat', label: 'Number only' }, { id: 'gauge', label: 'Gauge' }, { id: 'ring', label: 'Ring' }], defaultSize: { cols: 3, rows: 1 }, description: 'One number with its change and trend', category: 'Metrics' }, MetricWidget)

// ─── Trend: a measure over time ─────────────────────────────────────────────

export interface TrendData {
  series: Series[]
  format?: NumFormat
  target?: { value: number; label: string }
  // The number above the chart. Omit to show the chart alone.
  headline?: { label: string; value: number; previous?: number | null; deltaLabel?: string; goodWhen?: GoodWhen }
  // Shown in the header: "Last 30 days".
  range?: string
}

function TrendWidget({ instance, title, data, menu }: WidgetProps<TrendData | null>) {
  if (!data || !data.series.length || (data.series[0]?.points.length ?? 0) < 2) return <WidgetCard title={title} menu={menu}><Empty>Not enough data yet</Empty></WidgetCard>
  const action = data.range ? <span className="text-xs text-muted">{data.range}</span> : null
  const main = data.series.filter((s) => !s.muted)
  return (
    <WidgetCard title={title} menu={menu} action={action} bodyClassName={body}>
      {data.headline && instance.rows >= 1.5 && <Headline {...data.headline} format={data.format} />}
      {instance.variant === 'bars' ? (
        <BarChart data={main[0].points.map((p) => ({ label: p.x, value: main.length > 1 ? main.map((s) => s.points.find((q) => q.x === p.x)?.y ?? 0) : p.y }))} series={main.length > 1 ? main.map((s) => s.name) : undefined} orientation="vertical" highlight="last" format={data.format} limit={data.target?.value} minHeight={96} label={title} />
      ) : (
        <TrendChart minHeight={96} series={data.series} kind={instance.variant === 'line' ? 'line' : main.length > 1 && instance.variant === 'stacked' ? 'stacked' : 'area'} target={data.target} format={data.format} label={title} />
      )}
    </WidgetCard>
  )
}

export const trendWidget = (opts: ExampleOptions<TrendData | null>) =>
  define(opts, { variants: [{ id: 'area', label: 'Area' }, { id: 'line', label: 'Lines' }, { id: 'bars', label: 'Columns' }, { id: 'stacked', label: 'Stacked area' }], defaultSize: { cols: 8, rows: 2 }, description: 'A measure over time, with an optional comparison and target', category: 'Trends' }, TrendWidget)

// ─── Breakdown: parts of a whole, or a ranking ──────────────────────────────

export interface BreakdownData {
  parts: Array<Part & { href?: string }>
  format?: NumFormat
  // Bars past it turn the negative color (budget per category).
  limit?: number
  headline?: { label: string; value: number; previous?: number | null; goodWhen?: GoodWhen }
  range?: string
  // How many rows the bars variant shows before "See all".
  top?: number
  seeAll?: string
}

function BreakdownWidget({ instance, title, data, menu }: WidgetProps<BreakdownData | null>) {
  if (!data || !data.parts.length) return <WidgetCard title={title} menu={menu}><Empty>Nothing to break down yet</Empty></WidgetCard>
  const top = data.top ?? (instance.rows >= 2.5 ? 8 : instance.rows >= 1.5 ? 5 : 2)
  const sorted = [...data.parts].sort((a, b) => b.value - a.value)
  const action = data.range ? <span className="text-xs text-muted">{data.range}</span> : null
  return (
    <WidgetCard title={title} menu={menu} action={action} bodyClassName={body}>
      {data.headline && instance.rows >= 1.5 && <Headline {...data.headline} format={data.format} />}
      {instance.variant === 'segmented' ? (
        <SegmentedBar parts={sorted} format={data.format} label={title} />
      ) : instance.variant === 'columns' ? (
        <BarChart data={sorted.slice(0, 12).map((p): BarDatum => ({ label: p.label, value: p.value, href: p.href }))} orientation="vertical" highlight="max" format={data.format} limit={data.limit} minHeight={96} label={title} />
      ) : (
        <BarChart data={sorted.slice(0, top).map((p): BarDatum => ({ label: p.label, value: p.value, href: p.href }))} orientation="horizontal" format={data.format} limit={data.limit} label={title} />
      )}
      {data.seeAll && sorted.length > top && instance.variant === 'bars' && <a href={data.seeAll} className="mt-auto pt-3 text-xs font-medium text-muted hover:text-foreground">See all {sorted.length}</a>}
    </WidgetCard>
  )
}

export const breakdownWidget = (opts: ExampleOptions<BreakdownData | null>) =>
  define(opts, { variants: [{ id: 'bars', label: 'Ranked bars' }, { id: 'segmented', label: 'Share of total' }, { id: 'columns', label: 'Columns' }], defaultSize: { cols: 4, rows: 2 }, description: 'Where a total comes from, biggest first', category: 'Breakdowns' }, BreakdownWidget)

// ─── Progress: several things against their targets ─────────────────────────

export interface ProgressSetData {
  items: Array<{ label: string; value: number; max: number; detail?: string; href?: string }>
  format?: NumFormat
  // 'down': spend vs budget (high is bad). 'up': goals, quota (low is bad).
  goodWhen?: 'up' | 'down'
}

function ProgressSetWidget({ instance, title, data, menu }: WidgetProps<ProgressSetData | null>) {
  if (!data || !data.items.length) return <WidgetCard title={title} menu={menu}><Empty>No targets yet</Empty></WidgetCard>
  const goodWhen = data.goodWhen ?? 'up'
  return (
    <WidgetCard title={title} menu={menu} bodyClassName={instance.variant === 'rings' ? 'flex min-h-0 flex-wrap items-center justify-around gap-3 pt-0' : 'min-h-0 space-y-3 overflow-y-auto pt-0'}>
      {instance.variant === 'rings'
        ? data.items.slice(0, 4).map((it) => <Ring key={it.label} value={it.value} max={it.max} label={it.label} tone={severity(it.value, it.max, { goodWhen })} />)
        : data.items.map((it) => <Meter key={it.label} {...it} format={data.format} goodWhen={goodWhen} />)}
    </WidgetCard>
  )
}

export const progressSetWidget = (opts: ExampleOptions<ProgressSetData | null>) =>
  define(opts, { variants: [{ id: 'meters', label: 'Meters' }, { id: 'rings', label: 'Rings' }], defaultSize: { cols: 4, rows: 2 }, description: 'Several things against their targets', category: 'Progress' }, ProgressSetWidget)

// ─── Funnel: stages in order ────────────────────────────────────────────────

export interface FunnelData {
  stages: Array<{ label: string; value: number; href?: string }>
  format?: NumFormat
}

function FunnelWidget({ instance, title, data, menu }: WidgetProps<FunnelData | null>) {
  if (!data || data.stages.length < 2) return <WidgetCard title={title} menu={menu}><Empty>No stages yet</Empty></WidgetCard>
  return (
    <WidgetCard title={title} menu={menu} bodyClassName={body}>
      {instance.variant === 'columns' ? (
        <BarChart data={data.stages.map((s) => ({ label: s.label, value: s.value, href: s.href }))} orientation="vertical" format={data.format} minHeight={96} label={title} />
      ) : (
        <Funnel stages={data.stages} format={data.format} label={title} />
      )}
    </WidgetCard>
  )
}

export const funnelWidget = (opts: ExampleOptions<FunnelData | null>) =>
  define(opts, { variants: [{ id: 'funnel', label: 'Funnel' }, { id: 'columns', label: 'Columns' }], defaultSize: { cols: 6, rows: 2 }, description: 'How many make it through each stage', category: 'Flow' }, FunnelWidget)

// ─── Scatter: two measures per item ─────────────────────────────────────────

export interface ScatterData {
  points: ScatterPoint[]
  xLabel: string
  yLabel: string
  xFormat?: NumFormat
  yFormat?: NumFormat
}

function ScatterWidget({ title, data, menu }: WidgetProps<ScatterData | null>) {
  if (!data || data.points.length < 3) return <WidgetCard title={title} menu={menu}><Empty>Not enough items yet</Empty></WidgetCard>
  return (
    <WidgetCard title={title} menu={menu} bodyClassName={body}>
      <Scatter {...data} minHeight={120} label={title} />
    </WidgetCard>
  )
}

export const scatterWidget = (opts: ExampleOptions<ScatterData | null>) =>
  define(opts, { variants: [{ id: 'scatter', label: 'Scatter' }], defaultSize: { cols: 6, rows: 2 }, description: 'Two measures per item, to spot outliers', category: 'Relationships' }, ScatterWidget)
