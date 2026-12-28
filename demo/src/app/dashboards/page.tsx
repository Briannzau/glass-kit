'use client'

// The viz layer on one page: the page pattern (header, KPI strip, the chart that answers the
// question, then detail), plus the same data as editable widgets in a WidgetGrid.
import Shell from '@/components/Shell'
import { BarChart, Funnel, Gauge, Meter, Scatter, SegmentedBar, TrendChart } from '@/glass/viz/charts'
import { DashGrid, KpiStrip, PageHeader, Panel, RowList } from '@/glass/viz/patterns'
import { vizSample, VIZ_SAMPLE_LABEL } from '@/glass/viz/sample'
import { breakdownWidget, funnelWidget, metricWidget, progressSetWidget, scatterWidget, trendWidget } from '@/glass/viz/widgets'
import { instance } from '@/glass/widgets/layout'
import { createWidgetRegistry } from '@/glass/widgets/registry'
import { WidgetRegistryProvider } from '@/glass/widgets/context'
import WidgetGrid from '@/glass/widgets/WidgetGrid'

const data = vizSample()

const registry = createWidgetRegistry()
data.kpis.forEach((k, i) => registry.register(metricWidget({ id: `m${i}`, title: k.label, data: k })))
registry.register(trendWidget({ id: 'revenue', title: 'Revenue', data: data.revenue }))
registry.register(trendWidget({ id: 'activity', title: 'Team activity', data: data.activity, defaultVariant: 'line' }))
registry.register(breakdownWidget({ id: 'sources', title: 'Pipeline by source', data: data.pipelineBySource }))
registry.register(funnelWidget({ id: 'funnel', title: 'Conversion', data: data.funnel }))
registry.register(progressSetWidget({ id: 'quota', title: 'Quota by team', data: data.quota }))
registry.register(scatterWidget({ id: 'accounts', title: 'Accounts: size vs health', data: data.accounts }))
registry.register(metricWidget({ id: 'qtd', title: 'Quarter target', data: data.winRate, defaultVariant: 'gauge' }))

const LAYOUT = [
  instance('m0', 'm0', 'spark', 3, 1),
  instance('m1', 'm1', 'spark', 3, 1),
  instance('m2', 'm2', 'spark', 3, 1),
  instance('m3', 'm3', 'spark', 3, 1),
  instance('revenue', 'revenue', 'area', 8, 2),
  instance('qtd', 'qtd', 'gauge', 4, 2),
  instance('sources', 'sources', 'bars', 4, 2),
  instance('funnel', 'funnel', 'funnel', 4, 2),
  instance('quota', 'quota', 'meters', 4, 2),
  instance('accounts', 'accounts', 'scatter', 6, 2),
  instance('activity', 'activity', 'line', 6, 2),
]

export default function Charts() {
  return (
    <Shell title="Charts" subtitle={`A full report page, then the same numbers as tiles you can move · ${VIZ_SAMPLE_LABEL}`}>
      <div className="space-y-[var(--gap)]">
        <KpiStrip items={data.kpis} />
        <DashGrid>
          <Panel title="Revenue" span={8} action={<span className="text-xs text-muted">Last 12 months</span>} bodyClassName="flex min-h-72 flex-col">
            <TrendChart series={data.revenue.series} format={data.revenue.format} target={data.revenue.target} label="Revenue, last 12 months" />
          </Panel>
          <Panel title="Quarter target" span={4} bodyClassName="flex flex-col items-center justify-center gap-4">
            <Gauge value={data.winRate.value} max={data.winRate.max!} label="Quarter to date" format={data.winRate.format} caption={data.winRate.caption} />
          </Panel>
          <Panel title="Pipeline by source" span={4} seeAll={{ href: '#', label: 'See all sources' }}>
            <BarChart data={data.pipelineBySource.parts.map((p) => ({ label: p.label, value: p.value }))} format={data.pipelineBySource.format} label="Pipeline by source" />
          </Panel>
          <Panel title="Conversion" span={4}>
            <Funnel stages={data.funnel.stages} label="Conversion by stage" />
          </Panel>
          <Panel title="Accounts at risk" span={4} seeAll={{ href: '#', label: 'See all 12' }}>
            <RowList rows={data.risks} />
          </Panel>
          <Panel title="Share of pipeline" span={6}>
            <SegmentedBar parts={data.pipelineBySource.parts} format={data.pipelineBySource.format} label="Share of pipeline" />
          </Panel>
          <Panel title="Quota by team" span={6} bodyClassName="space-y-3">
            {data.quota.items.map((q) => <Meter key={q.label} {...q} format={data.quota.format} goodWhen="up" />)}
          </Panel>
          <Panel title="Accounts: size vs health" span={6} bodyClassName="flex min-h-72 flex-col">
            <Scatter {...data.accounts} label="Accounts by size and health" />
          </Panel>
          <Panel title="Activity by month" span={6} bodyClassName="flex min-h-72 flex-col">
            <BarChart data={data.activity.series[0].points.map((p, i) => ({ label: p.x, value: data.activity.series.map((s) => s.points[i].y) }))} series={data.activity.series.map((s) => s.name)} label="Activity by month" />
          </Panel>
        </DashGrid>
      </div>
      <div className="mt-[calc(var(--gap)*2)]" />
      <WidgetRegistryProvider registry={registry}>
        <WidgetGrid defaultLayout={LAYOUT} registry={registry} label="Viz widgets" storageKey="glass.viz-demo.v1" header={(tools) => <PageHeader as="h2" title="The same numbers as tiles" subtitle="Edit layout to move them. Switch styles from each tile's menu." actions={tools} />} />
      </WidgetRegistryProvider>
    </Shell>
  )
}
