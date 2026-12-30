'use client'

// The next trip, over a picture of it.
import type { WidgetProps } from '../../registry'
import WidgetCard from '../../WidgetCard'
import { define, type ExampleOptions } from '../shared'
import { Landscape } from './art'

export interface TripData {
  place: string
  // "Jan 9 to 16".
  dates: string
  days: number
  // First names; shown as initials.
  people?: string[]
  // A photo URL. Without one, a view is drawn from the theme.
  image?: string
}

function TripWidget({ title, data, menu }: WidgetProps<TripData>) {
  return (
    <WidgetCard bare title={title} menu={menu} className="max-md:min-h-72 text-white [&_header_button]:text-white" bodyClassName="flex flex-col justify-end">
      <div aria-hidden className="absolute inset-0 -z-10">
        {data.image ? <div className="h-full w-full" style={{ background: `center / cover url("${data.image}")` }} /> : <Landscape className="h-full w-full" />}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(8_10_24/0.4),transparent_35%,rgb(8_10_24/0.72))]" />
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl leading-tight font-semibold tracking-tight">{data.place}</p>
          <p className="mt-0.5 text-[13px] text-white/90">{data.dates}</p>
          {data.people && (
            <ul className="mt-2 flex" aria-label={`Going: ${data.people.join(', ')}`}>
              {data.people.map((p, i) => <li key={p} className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white/90 text-[11px] font-semibold first:ml-0" style={{ background: `color-mix(in oklab, var(--accent-${(i % 3) + 1}) 50%, var(--art-base))` }}>{p[0]}</li>)}
            </ul>
          )}
        </div>
        <p className="shrink-0 text-right">
          <span className="num block text-5xl leading-none font-semibold tracking-tighter">{data.days}</span>
          <span className="text-xs text-white/90">days to go</span>
        </p>
      </div>
    </WidgetCard>
  )
}

export const tripWidget = (opts: ExampleOptions<TripData>) =>
  define(opts, { description: 'A countdown over a picture of the place.', category: 'Everyday', defaultSize: { cols: 4, rows: 2 }, variants: [{ id: 'photo', label: 'Photo' }] }, TripWidget)
