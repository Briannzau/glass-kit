'use client'

import Shell from '@/components/Shell'
import { PageHeader } from '@/glass/viz/patterns'
import { EXAMPLE_LAYOUT } from '@/glass/widgets/examples'
import { instance } from '@/glass/widgets/layout'
import WidgetGrid from '@/glass/widgets/WidgetGrid'

const LAYOUT = [...EXAMPLE_LAYOUT.slice(0, 10), instance('globe', 'globe', 'spin', 8, 2), instance('goals', 'goals', 'rings', 4, 2), ...EXAMPLE_LAYOUT.slice(10, 12), instance('steps', 'steps', 'area', 4, 2), ...EXAMPLE_LAYOUT.slice(13)]

export default function Overview() {
  return (
    <Shell>
      <WidgetGrid defaultLayout={LAYOUT} label="Overview" storageKey="glass.overview.v2" header={(tools) => <PageHeader title="Overview" subtitle="Everyday widgets on sample data. Edit layout to move, resize or add." actions={tools} />} />
    </Shell>
  )
}
