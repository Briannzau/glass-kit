'use client'

import { Component, type ErrorInfo, type ReactNode } from 'react'
import type { WidgetDefinition } from './registry'
import type { WidgetInstance } from './layout'
import WidgetCard, { Empty, WidgetSkeleton } from './WidgetCard'

const noData = () => undefined

// One tile's content: runs the widget's useData(), shows its skeleton until data arrives,
// and catches a crash so one widget can't take the dashboard down.
export function WidgetView({ def, instance, menu, onChange, data: given }: { def: WidgetDefinition; instance: WidgetInstance; menu: ReactNode; onChange: (next: WidgetInstance) => void; data?: unknown }) {
  return (
    <WidgetBoundary title={def.title} menu={menu}>
      <Body def={def} instance={instance} menu={menu} onChange={onChange} given={given} />
    </WidgetBoundary>
  )
}

function Body({ def, instance, menu, onChange, given }: { def: WidgetDefinition; instance: WidgetInstance; menu: ReactNode; onChange: (next: WidgetInstance) => void; given?: unknown }) {
  // A tile's definition never changes, so this is always the same hook.
  const useData = def.useData ?? noData
  const live = useData()
  const data = given !== undefined ? given : def.useData ? live : def.data
  const Skeleton = def.Skeleton ?? WidgetSkeleton
  if (data === undefined) return <Skeleton />
  return <def.Component instance={instance} title={def.title} data={data} menu={menu} onChange={onChange} />
}

class WidgetBoundary extends Component<{ title: string; menu: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`Widget "${this.props.title}" failed`, error, info.componentStack)
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <WidgetCard title={this.props.title} menu={this.props.menu}>
        <Empty>This widget couldn&apos;t load</Empty>
      </WidgetCard>
    )
  }
}
