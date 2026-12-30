'use client'

// Lights around the house: tap a lamp to switch it, slide to dim the ones that are on.
import { useState } from 'react'
import { Lamp } from '../../../components/icons'
import { cn } from '../../../lib/cn'
import type { WidgetProps } from '../../registry'
import WidgetCard, { Empty } from '../../WidgetCard'
import { define, type ExampleOptions } from '../shared'

export interface LightsData {
  rooms: Array<{ id: string; name: string; on: boolean }>
  // 10 to 100.
  brightness?: number
  onToggle?: (id: string, on: boolean) => void
  onDim?: (brightness: number) => void
}

function LightsWidget({ instance, title, data, menu }: WidgetProps<LightsData>) {
  const [on, setOn] = useState<Record<string, boolean>>({})
  const [level, setLevel] = useState(data.brightness ?? 70)
  const isOn = (r: LightsData['rooms'][number]) => on[r.id] ?? r.on
  if (data.rooms.length === 0) return <WidgetCard title={title} menu={menu}><Empty>No lights yet</Empty></WidgetCard>
  // Too short for two lines of rooms and a dimmer: one line of rooms.
  const short = instance.rows < 1.75
  const lit = data.rooms.filter(isOn).length
  return (
    <WidgetCard title={title} menu={menu} action={<span className="text-xs text-muted">{lit} on</span>} bodyClassName="flex flex-col gap-3 pt-0">
      <ul className={cn('grid min-h-0 flex-1 gap-2', short ? 'grid-cols-4' : 'grid-cols-2')}>
        {data.rooms.slice(0, 4).map((r) => {
          const active = isOn(r)
          return (
            <li key={r.id}>
              <button type="button" aria-pressed={active} onClick={() => { setOn((s) => ({ ...s, [r.id]: !active })); data.onToggle?.(r.id, !active) }} className={cn('press relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[calc(var(--radius)*0.7)] bg-surface-2 p-3 text-left', short ? 'min-h-11' : 'min-h-20')}>
                <span aria-hidden className="absolute inset-0 transition-opacity duration-300" style={{ opacity: active ? 0.25 + level / 135 : 0, background: 'radial-gradient(130% 120% at 85% 0%, color-mix(in oklab, var(--art-warm) 80%, #fff), color-mix(in oklab, var(--art-warm) 45%, transparent) 50%, transparent 85%)' }} />
                {!short && <Lamp className={cn('relative h-5 w-5', !active && 'text-muted')} />}
                <span className="relative">
                  <span className="block truncate text-[13px] font-medium">{r.name}</span>
                  <span className={cn('num block text-xs', !active && 'text-muted')}>{active ? `${level}%` : 'Off'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {!short && <input type="range" min={10} max={100} step={5} value={level} disabled={lit === 0} onChange={(e) => { setLevel(Number(e.target.value)); data.onDim?.(Number(e.target.value)) }} aria-label="Brightness" className="studio-range h-6 w-full cursor-pointer disabled:opacity-50" style={{ '--pct': `${((level - 10) / 90) * 100}%` } as React.CSSProperties} />}
    </WidgetCard>
  )
}

export const lightsWidget = (opts: ExampleOptions<LightsData>) =>
  define(opts, { description: 'Room lights with a dimmer.', category: 'Everyday', defaultSize: { cols: 4, rows: 2 }, variants: [{ id: 'rooms', label: 'Rooms' }] }, LightsWidget)
