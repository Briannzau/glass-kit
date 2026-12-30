'use client'

// The Studio's live preview: real example widgets on labeled sample data, in the current theme.
import { useMemo, useState } from 'react'
import { Segmented } from './controls'
import { registerExamples } from '../../widgets/examples'
import { createWidgetRegistry } from '../../widgets/registry'
import { WidgetView } from '../../widgets/WidgetView'
import { WidgetRegistryProvider } from '../../widgets/context'

function Live({ registry, type, variant, className }: { registry: ReturnType<typeof createWidgetRegistry>; type: string; variant?: string; className?: string }) {
  const def = registry.get(type)
  if (!def) return null
  const instance = { id: `preview-${type}`, ...registry.create(type), ...(variant ? { variant } : {}) }
  return (
    <div className={className}>
      <WidgetView def={def} instance={instance} menu={null} onChange={() => {}} />
    </div>
  )
}

export function StudioPreview({ compact }: { compact?: boolean }) {
  const registry = useMemo(() => {
    const r = createWidgetRegistry()
    registerExamples(r)
    return r
  }, [])
  return (
    <WidgetRegistryProvider registry={registry}>
      <div className="grid grid-cols-2 gap-[var(--gap)]">
        <Live registry={registry} className="col-span-2 sm:h-64" type="now-playing" />
        <Live registry={registry} className="col-span-2 h-72 sm:col-span-1" type="weather" />
        <Live registry={registry} className="col-span-2 h-72 sm:col-span-1" type="rings" />
        <Live registry={registry} className="col-span-2 h-72" type={compact ? 'reading' : 'steps'} />
        {!compact && <Live registry={registry} className="col-span-2 h-72 sm:col-span-1" type="lights" />}
        {!compact && <Live registry={registry} className="col-span-2 h-72 sm:col-span-1" type="trip" />}
      </div>
    </WidgetRegistryProvider>
  )
}

export default StudioPreview

// Every registered widget that has more than one variant, with a picker and a live preview.
// The variant system at a glance; put it in the Studio's Widgets tab.
export function WidgetVariantGallery({ registry }: { registry: ReturnType<typeof createWidgetRegistry> }) {
  const types = registry.list().filter((d) => d.variants.length > 1)
  const [picked, setPicked] = useState<Record<string, string>>({})
  return (
    <WidgetRegistryProvider registry={registry}>
      <ul className="space-y-5">
        {types.map((def) => {
          const current = picked[def.id] ?? def.defaultVariant ?? def.variants[0].id
          return (
            <li key={def.id} className="space-y-2">
              <p className="text-[13px] font-medium">{def.title}</p>
              <Segmented label={`${def.title} style`} value={current} onChange={(v) => setPicked((p) => ({ ...p, [def.id]: v }))} options={def.variants.map((v) => ({ value: v.id, label: v.label }))} className="flex-wrap" />
              <Live registry={registry} type={def.id} variant={current} className={def.defaultSize.rows < 1.5 ? 'h-36' : 'h-72'} />
            </li>
          )
        })}
      </ul>
    </WidgetRegistryProvider>
  )
}
