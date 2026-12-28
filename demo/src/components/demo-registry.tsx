'use client'

// What a project does once at startup: register its widgets, and any backgrounds or templates of its own.
import { registerBackground, type BackgroundProps } from '@/glass/components/background/registry'
import { registerTemplate } from '@/glass/theme/templates'
import { registerExamples } from '@/glass/widgets/examples'
import { globeWidget } from '@/glass/widgets/examples/globe/Globe'
import { sampleData } from '@/glass/widgets/examples/sample-data'
import { widgets } from '@/glass/widgets/registry'
import { inferColumns } from '@/glass/viz/schema'
import { tilesFromData } from '@/glass/viz/from-data'
import { sampleTables } from '@/glass/viz/sample'

// A project-owned background: a slow conic sweep in the accents. Pure CSS, so it costs nothing.
function ConicSweep({ still }: BackgroundProps) {
  return (
    <div
      className={`absolute -inset-[25%] opacity-40 blur-3xl [[data-mode=light]_&]:opacity-25 ${still ? '' : 'animate-[spin_60s_linear_infinite]'}`}
      style={{ background: 'conic-gradient(from 90deg at 50% 50%, var(--accent-1), var(--accent-2), var(--accent-3), var(--accent-1))' }}
    />
  )
}

let done = false
export function registerDemoExtras() {
  if (done) return
  done = true
  const data = sampleData()
  registerExamples(widgets, data)
  widgets.register(globeWidget({ id: 'globe', title: 'Places you have been', data: data.globe, memberSafe: true }))
  // Tiles from raw rows: describe the tables (here, inferred from the rows) and Add tile lists a tile
  // for each fitting view, grouped under the table's name, with the real numbers as its preview.
  const rows = sampleTables()
  const tables = [
    { name: 'opportunities', label: 'Opportunities', columns: inferColumns(rows.opportunities).map((c) => (c.name === 'stage' ? { ...c, order: ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5'] } : c)) },
    { name: 'meetings', label: 'Meetings', columns: inferColumns(rows.meetings) },
  ]
  for (const def of tilesFromData(tables, rows, { today: '2026-12-07', globe: (o) => globeWidget(o) })) widgets.register(def)
  registerBackground('conic', ConicSweep, { label: 'Conic sweep', hint: 'Registered by this demo with registerBackground()' })
  registerTemplate({ id: 'ember', name: 'Ember (demo)', mode: 'dark', background: '#120b08', text: '#fff6ef', accentPrimary: '#ff7a45', accentSecondary: '#ffc53d', accentTertiary: '#ff4d6d', positive: '#95de64', negative: '#ff7875', warning: '#ffd666', glass: [0.08, 22], font: 'space-grotesk', numberFont: 'display', backdrop: 'conic', radius: 16 })
}
