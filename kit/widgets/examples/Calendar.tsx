'use client'

// A calendar: the day by the hour (with a week strip to pick the day), the whole week, or an agenda.
import { useState } from 'react'
import { cn } from '../../lib/cn'
import type { WidgetProps } from '../registry'
import WidgetCard, { Empty } from '../WidgetCard'
import { TimeGrid, type TimedEvent } from '../../viz/calendar'
import { useSize } from '../../viz/frame'
import { define, TONE_TEXT, type ExampleOptions, type Tone } from './shared'

export interface CalendarEvent {
  id: string
  // "09:30" or "All day".
  time: string
  // "10:15". Without it a timed event lasts 30 minutes.
  end?: string
  title: string
  tone?: Tone
}

export interface CalendarData {
  // ISO date of today; days[] should include it.
  today: string
  days: Array<{ date: string; events: CalendarEvent[] }>
}

const day = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })

// Week: seven columns of time. Day: the week strip to pick a day, then that day's hours.
// Agenda: the picked day as a list (fits a small tile). The header switches Day and Week in place.
function CalendarWidget(props: WidgetProps<CalendarData>) {
  // Seven columns need room: under ~520px (a phone, a narrow tile) the calendar shows the day.
  const [ref, size] = useSize<HTMLDivElement>()
  return (
    <div ref={ref} className="h-full min-h-0">
      <CalendarBody {...props} narrow={size.width > 0 && size.width < 520} />
    </div>
  )
}

function CalendarBody({ instance, title, data, menu, narrow }: WidgetProps<CalendarData> & { narrow: boolean }) {
  const [picked, setPicked] = useState(data.today)
  const initial: 'day' | 'week' = instance.variant === 'week' ? 'week' : 'day'
  const [view, setView] = useState<'day' | 'week'>(initial)
  const selected = data.days.find((d) => d.date === picked) ?? data.days[0]
  if (!selected) return <WidgetCard title={title} menu={menu}><Empty>No days to show</Empty></WidgetCard>
  const agendaOnly = instance.variant === 'agenda'
  const week = data.days.slice(0, 7)
  const events: TimedEvent[] = week.flatMap((d) => d.events.map((e) => ({ ...e, id: `${d.date}-${e.id}`, date: d.date })))
  const toggle = !agendaOnly && !narrow && (
    <div role="radiogroup" aria-label="Calendar view" className="flex rounded-full border border-border p-0.5 text-[11px]">
      {(['day', 'week'] as const).map((v) => (
        <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className={cn('press h-7 min-w-11 cursor-pointer rounded-full px-2 font-medium capitalize', view === v ? 'bg-[rgba(var(--accent-1-rgb),0.2)] text-foreground' : 'text-muted hover:text-foreground')}>
          {v}
        </button>
      ))}
    </div>
  )
  if (!agendaOnly && view === 'week' && !narrow) {
    return (
      <WidgetCard title={title} menu={menu} action={toggle} bodyClassName="flex min-h-0 flex-col pt-0">
        <TimeGrid days={week.map((d) => d.date)} events={events} today={data.today} onPickDay={(d) => { setPicked(d); setView('day') }} hourHeight={instance.rows >= 2.5 ? 40 : 32} className="min-h-0 flex-1" />
      </WidgetCard>
    )
  }
  const strip = (
    <div role="group" aria-label="Days" className="grid shrink-0 grid-cols-7 gap-1">
      {week.map((d) => {
        const active = d.date === selected.date
        return (
          <button
            key={d.date}
            type="button"
            aria-pressed={active}
            aria-label={`${day(d.date, { weekday: 'long', month: 'long', day: 'numeric' })}, ${d.events.length} events`}
            onClick={() => setPicked(d.date)}
            className={cn('press flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[calc(var(--radius)*0.5)] text-[11px]', active ? 'text-white' : 'bg-surface-2 hover:text-foreground', d.date === data.today && !active && 'ring-1 ring-[var(--focus-ring)]')}
            style={active ? { background: 'var(--gradient-primary)' } : undefined}
          >
            <span className={active ? 'text-white/80' : 'text-muted'}>{day(d.date, { weekday: 'narrow' })}</span>
            <span className="num text-[14px] font-semibold">{day(d.date, { day: 'numeric' })}</span>
            <span className="flex h-1.5 gap-0.5">{d.events.slice(0, 3).map((e) => <span key={e.id} className={cn('h-1 w-1 rounded-full', active ? 'bg-white' : 'bg-accent-1')} />)}</span>
          </button>
        )
      })}
    </div>
  )
  const dayEvents = events.filter((e) => e.date === selected.date)
  // A day grid needs room; on a one-row or narrow tile the day shows as a list.
  const asGrid = !agendaOnly && instance.rows >= 1.5 && dayEvents.length > 0
  return (
    <WidgetCard title={title} menu={menu} action={toggle || <span className="text-xs text-muted">{day(selected.date, { weekday: 'long', month: 'short', day: 'numeric' })}</span>} bodyClassName="flex min-h-0 flex-col gap-2.5 pt-0">
      {!agendaOnly && strip}
      {asGrid ? (
        <TimeGrid days={[selected.date]} events={dayEvents} today={data.today} hourHeight={instance.rows >= 2.5 ? 44 : 34} className="min-h-0 flex-1" />
      ) : (
        <ol className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {selected.events.length === 0 && <li className="py-4 text-center text-[13px] text-muted">Nothing scheduled</li>}
          {selected.events.map((e) => (
            <li key={e.id} className="flex min-h-11 items-center gap-3 rounded-[calc(var(--radius)*0.5)] bg-surface-2 px-2.5">
              <span className="num w-12 shrink-0 text-xs text-muted">{e.time}</span>
              <span className={cn('h-6 w-0.5 shrink-0 rounded-full', e.tone ? `bg-current ${TONE_TEXT[e.tone]}` : 'bg-accent-1')} />
              <span className="min-w-0 flex-1 truncate text-[13px]">{e.title}</span>
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  )
}

export const calendarWidget = (opts: ExampleOptions<CalendarData>) =>
  define(opts, { description: 'Your day or week by the hour.', category: 'Schedule', defaultSize: { cols: 6, rows: 3 }, variants: [{ id: 'strip', label: 'Day' }, { id: 'week', label: 'Week' }, { id: 'agenda', label: 'Agenda only' }] }, CalendarWidget)
