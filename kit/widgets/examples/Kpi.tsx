'use client'

// KPI: one number that matters, four ways to show it.
import Num from '../../components/motion/Num'
import Progress from '../../components/ui/Progress'
import { ArrowUpRight } from '../../components/icons'
import { cn } from '../../lib/cn'
import { Sparkline } from '../charts/Charts'
import type { WidgetProps } from '../registry'
import WidgetCard, { Empty } from '../WidgetCard'
import { define, TONE_TEXT, type ExampleOptions, type Tone } from './shared'

export interface KpiData {
  label: string
  value: number
  // Intl.NumberFormat options: { style: 'percent' }, { notation: 'compact' }, { style: 'unit', unit: 'millisecond' }...
  format?: Intl.NumberFormatOptions
  // One line under the number: "+8.2% vs last week".
  detail?: string
  tone?: Tone
  series?: number[]
  // 0 to 100, for the progress variant.
  progress?: number | null
  href?: string
}

const SPARK = { positive: 'positive', negative: 'negative', warning: 'warning', neutral: 'accent' } as const

function KpiWidget({ instance, title, data: kpi, menu }: WidgetProps<KpiData | null>) {
  if (!kpi) return <WidgetCard title={title} menu={menu}><Empty>No data yet</Empty></WidgetCard>
  const tone = kpi.tone ?? 'neutral'
  const value = <Num value={kpi.value} format={kpi.format} className="num font-semibold tracking-tight" />
  const wrap = (children: React.ReactNode, className?: string) => (kpi.href ? <a href={kpi.href} className={cn('group block', className)}>{children}</a> : <div className={className}>{children}</div>)

  if (instance.variant === 'gradient-hero') {
    return (
      <WidgetCard bare menu={menu} className="text-white [&_header_button]:text-white" bodyClassName="flex flex-col justify-end">
        <div aria-hidden className="absolute inset-0 -z-10" style={{ background: 'var(--gradient-primary)' }} />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_100%_0%,rgba(255,255,255,0.28),transparent)]" />
        {wrap(
          <>
            <p className="text-xs font-medium text-white/80">{kpi.label}</p>
            <span className="mt-1 block text-3xl md:text-[2.1rem]">{value}</span>
            {kpi.detail && <p className="mt-1 truncate text-xs text-white/80">{kpi.detail}</p>}
          </>
        )}
      </WidgetCard>
    )
  }

  if (instance.variant === 'stat-strip') {
    return (
      <WidgetCard menu={menu} bodyClassName="flex items-center gap-4 pt-0">
        {wrap(
          <>
            <span className="min-w-0">
              <span className="block truncate text-xs text-muted">{kpi.label}</span>
              <span className="block text-xl">{value}</span>
            </span>
            {kpi.detail && <span className={cn('ml-auto truncate text-xs', TONE_TEXT[tone])}>{kpi.detail}</span>}
          </>,
          'flex min-w-0 flex-1 items-center gap-4'
        )}
      </WidgetCard>
    )
  }

  return (
    <WidgetCard menu={menu} title={<span className="font-medium text-muted">{kpi.label}</span>} bodyClassName="flex flex-col pt-0">
      {wrap(
        <>
          <span className="flex items-center gap-1">
            <span className="text-xl sm:text-2xl md:text-[1.7rem]">{value}</span>
            {kpi.href && <ArrowUpRight className="h-4 w-4 text-muted opacity-0 transition-opacity group-hover:opacity-100" />}
          </span>
          {kpi.detail && <span className={cn('block truncate text-xs', TONE_TEXT[tone])}>{kpi.detail}</span>}
        </>
      )}
      <div className={cn(instance.variant === 'card-progress' ? 'mt-auto pt-2' : 'relative mt-2 min-h-9 flex-1 md:min-h-0')}>
        {instance.variant === 'card-progress' && kpi.progress != null ? (
          <Progress percent={kpi.progress} tone={tone === 'negative' ? 'urgent' : tone === 'warning' ? 'warning' : 'neutral'} label={`${kpi.label}: ${kpi.progress}%`} />
        ) : (
          <Sparkline values={kpi.series ?? []} tone={SPARK[tone]} label={`${kpi.label} trend`} className="absolute inset-0 h-full" />
        )}
      </div>
    </WidgetCard>
  )
}

export function KpiSkeleton() {
  return (
    <div className="glass flex h-full flex-col gap-2 p-[var(--pad)]" aria-hidden>
      <span className="skeleton h-3 w-24 rounded" />
      <span className="skeleton h-7 w-32 rounded" />
      <span className="skeleton mt-auto h-8 w-full rounded" />
    </div>
  )
}

export const kpiWidget = (opts: ExampleOptions<KpiData | null>) =>
  define(
    opts,
    {
      description: 'One number that matters, with its trend.',
      category: 'Metrics',
      defaultSize: { cols: 3, rows: 1 },
      variants: [
        { id: 'card-sparkline', label: 'Card + sparkline' },
        { id: 'card-progress', label: 'Card + progress' },
        { id: 'gradient-hero', label: 'Gradient hero' },
        { id: 'stat-strip', label: 'Stat strip' },
      ],
    },
    KpiWidget,
    KpiSkeleton
  )
