'use client'

// Where things happen, on a globe. Needs the optional `cobe` peer; the canvas loads lazily.
// Register it separately (it isn't in registerExamples) so projects without cobe never import it:
//   import { globeWidget } from './glass/widgets/examples/globe/Globe'
import { lazy, Suspense } from 'react'
import type { WidgetProps } from '../../registry'
import WidgetCard, { Empty } from '../../WidgetCard'
import { define, formatter, type ExampleOptions, type GlobeData } from '../shared'

const GlobeCanvas = lazy(() => import('./GlobeCanvas'))

function GlobeWidget({ instance, title, data, menu }: WidgetProps<GlobeData>) {
  const format = formatter(data.format)
  if (data.places.length === 0) return <WidgetCard title={title} menu={menu}><Empty>No places yet</Empty></WidgetCard>
  const top = [...data.places].sort((a, b) => b.value - a.value)
  const total = top.reduce((s, p) => s + p.value, 0)
  const summary = `${data.label}: ${format(total)} across ${top.length} places, most in ${top.slice(0, 3).map((p) => p.label).join(', ')}`
  return (
    <WidgetCard title={title} menu={menu} bodyClassName="grid min-h-0 gap-3 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col gap-2 overflow-y-auto">
        <p className="sr-only">{summary}</p>
        <div className="rounded-[calc(var(--radius)*0.6)] bg-surface-2 p-2.5">
          <p className="text-[11px] text-muted">{data.label}</p>
          <p className="num text-lg font-semibold">{format(total)}</p>
        </div>
        <ol className="space-y-1.5">
          {top.slice(0, 5).map((p, i) => (
            <li key={p.label} className="flex items-center gap-2 text-[13px]">
              <span className="num w-4 text-xs text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{p.label}{p.label === data.home?.label && <span className="ml-1 text-[11px] text-accent-1">home</span>}</span>
              <span className="num shrink-0 text-muted">{format(p.value)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="relative flex max-md:min-h-[220px] items-center justify-center">
        <Suspense fallback={<div aria-hidden className="skeleton mx-auto aspect-square h-full max-h-[280px] rounded-full" />}>
          <GlobeCanvas data={data} spin={instance.variant !== 'static'} label={summary} />
        </Suspense>
      </div>
    </WidgetCard>
  )
}

export const globeWidget = (opts: ExampleOptions<GlobeData>) =>
  define(opts, { description: 'Places on a globe, with a ranked list.', category: 'Maps', defaultSize: { cols: 6, rows: 2 }, variants: [{ id: 'spin', label: 'Spinning' }, { id: 'static', label: 'Still' }] }, GlobeWidget)
