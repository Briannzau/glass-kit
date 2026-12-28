'use client'

// A day or week as a time grid: hours down the side, one column per day, events as blocks sized by
// their length. Overlapping events share the column side by side. All-day events sit in a strip on
// top. Data is plain: ISO dates and "HH:MM" times, so any calendar source maps onto it.
import { useEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { TONE_COLOR, type Tone } from './scale'

export interface TimedEvent {
  id: string
  // ISO date, "2026-12-08".
  date: string
  // "09:30", or "All day".
  time: string
  // "10:15". Without it the event lasts 30 minutes.
  end?: string
  title: string
  tone?: Tone
  href?: string
}

const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })

const hourLabel = (h: number) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`)

// Places timed events: start, end and which lane of how many when they overlap.
export function layoutDay(events: TimedEvent[]): Array<TimedEvent & { start: number; stop: number; lane: number; lanes: number }> {
  const timed = events
    .map((e) => {
      const start = toMin(e.time)
      if (start === null) return null
      const stop = Math.max(start + 15, toMin(e.end ?? '') ?? start + 30)
      return { ...e, start, stop, lane: 0, lanes: 1 }
    })
    .filter((e): e is NonNullable<typeof e> => e !== null)
    .sort((a, b) => a.start - b.start || b.stop - a.stop)
  // Group events that overlap in a chain, then give each the first free lane in its group.
  let group: typeof timed = []
  let groupEnd = -1
  const flush = () => {
    const lanes = Math.max(1, ...group.map((e) => e.lane + 1))
    for (const e of group) e.lanes = lanes
    group = []
  }
  for (const e of timed) {
    if (e.start >= groupEnd) flush()
    const used = new Set(group.filter((g) => g.stop > e.start).map((g) => g.lane))
    let lane = 0
    while (used.has(lane)) lane++
    e.lane = lane
    group.push(e)
    groupEnd = Math.max(groupEnd, e.stop)
  }
  flush()
  return timed
}

export interface TimeGridProps {
  // The days to show as columns, in order (one for a day view, seven for a week).
  days: string[]
  events: TimedEvent[]
  today?: string
  // First and last hour shown. Defaults fit the events, at least 8 AM to 6 PM.
  startHour?: number
  endHour?: number
  // Pixel height of one hour.
  hourHeight?: number
  onPickDay?: (iso: string) => void
  className?: string
}

export function TimeGrid({ days, events, today, startHour, endHour, hourHeight = 44, onPickDay, className }: TimeGridProps) {
  const scroller = useRef<HTMLDivElement>(null)
  const byDay = days.map((d) => events.filter((e) => e.date === d))
  const timedMins = events.map((e) => toMin(e.time)).filter((m): m is number => m !== null)
  const ends = events.map((e) => toMin(e.end ?? '') ?? (toMin(e.time) ?? 0) + 30)
  const first = startHour ?? Math.min(8, ...timedMins.map((m) => Math.floor(m / 60)))
  const last = endHour ?? Math.max(18, ...ends.map((m) => Math.ceil(m / 60)))
  const hours = Array.from({ length: Math.max(1, last - first) }, (_, i) => first + i)
  const allDay = byDay.map((list) => list.filter((e) => toMin(e.time) === null))
  const hasAllDay = allDay.some((l) => l.length > 0)
  // The now line is set after mount (server and client clocks differ) and moves each minute.
  const [nowMin, setNowMin] = useState(-1)
  useEffect(() => {
    const tick = () => setNowMin(new Date().getHours() * 60 + new Date().getMinutes())
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])
  const todayCol = today ? days.indexOf(today) : -1
  const cols = `3rem repeat(${days.length}, minmax(0, 1fr))`

  // Start scrolled to the first event (or 8 AM) so the morning isn't hidden below the fold.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const firstEvent = timedMins.length ? Math.min(...timedMins) : 8 * 60
    el.scrollTop = Math.max(0, ((firstEvent - first * 60) / 60) * hourHeight - 8)
    // Only on mount and when the visible days change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.join()])

  const summary = days.map((d, i) => `${dayLabel(d, { weekday: 'long', month: 'short', day: 'numeric' })}: ${byDay[i].length ? byDay[i].map((e) => `${e.time} ${e.title}`).join(', ') : 'nothing scheduled'}`).join('. ')

  return (
    <div className={cn('flex min-h-0 flex-col', className)} role="group" aria-label={summary}>
      {days.length > 1 && (
        <div className="grid shrink-0 border-b border-border pb-1.5" style={{ gridTemplateColumns: cols }}>
          <span />
          {days.map((d) => (
            <button key={d} type="button" onClick={() => onPickDay?.(d)} disabled={!onPickDay} aria-label={`Open ${dayLabel(d, { weekday: 'long', month: 'long', day: 'numeric' })}`} className={cn('press flex min-w-0 cursor-pointer flex-col items-center rounded-md py-0.5 disabled:cursor-default', d === today ? 'text-foreground' : 'text-muted')}>
              <span className="text-[11px]">{dayLabel(d, { weekday: 'short' })}</span>
              <span className={cn('num grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold', d === today && 'text-white')} style={d === today ? { background: 'var(--gradient-primary)' } : undefined}>
                {dayLabel(d, { day: 'numeric' })}
              </span>
            </button>
          ))}
        </div>
      )}
      {hasAllDay && (
        <div className="grid shrink-0 gap-x-1 border-b border-border py-1" style={{ gridTemplateColumns: cols }}>
          <span className="self-center text-[10px] text-muted">All day</span>
          {allDay.map((list, i) => (
            <div key={days[i]} className="min-w-0 space-y-0.5">
              {list.map((e) => (
                <p key={e.id} className="truncate rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ background: `color-mix(in srgb, ${TONE_COLOR[e.tone ?? 'neutral'] ?? 'var(--accent-1)'} 22%, transparent)` }}>
                  {e.title}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto" aria-hidden>
        <div className="relative grid" style={{ gridTemplateColumns: cols, height: hours.length * hourHeight }}>
          {/* Hour labels and lines */}
          <div className="relative">
            {hours.map((h, i) => (
              <span key={h} className="num absolute right-2 -translate-y-1/2 text-[10px] text-muted" style={{ top: i * hourHeight }}>
                {i === 0 ? '' : hourLabel(h)}
              </span>
            ))}
          </div>
          {days.map((d, col) => (
            <div key={d} className={cn('relative border-l border-border', col === todayCol && 'bg-[rgba(var(--accent-1-rgb),0.04)]')}>
              {hours.map((h, i) => <span key={h} className="absolute inset-x-0 border-t border-[var(--track)]" style={{ top: i * hourHeight }} />)}
              {layoutDay(byDay[col]).map((e) => {
                const top = ((e.start - first * 60) / 60) * hourHeight
                const height = Math.max(18, ((e.stop - e.start) / 60) * hourHeight - 2)
                const color = e.tone && e.tone !== 'neutral' ? TONE_COLOR[e.tone] : 'var(--accent-1)'
                const Tag = e.href ? 'a' : 'div'
                return (
                  <Tag
                    key={e.id}
                    {...(e.href ? { href: e.href } : {})}
                    className="absolute overflow-hidden rounded-md border-l-2 px-1.5 py-0.5 text-[11px] leading-tight"
                    style={{ top: top + 1, height, left: `calc(${(e.lane / e.lanes) * 100}% + 2px)`, width: `calc(${100 / e.lanes}% - 4px)`, borderColor: color, background: `color-mix(in srgb, ${color} 18%, rgba(var(--bg-rgb),0.6))` }}
                  >
                    <span className="block truncate font-medium">{e.title}</span>
                    {height > 30 && <span className="num block truncate text-muted">{e.time}{e.end ? ` to ${e.end}` : ''}</span>}
                  </Tag>
                )
              })}
              {col === todayCol && nowMin >= first * 60 && nowMin <= last * 60 && (
                <span className="absolute inset-x-0 z-10 h-0.5 bg-[var(--negative)]" style={{ top: ((nowMin - first * 60) / 60) * hourHeight }}>
                  <span className="absolute -top-[3px] -left-1 h-2 w-2 rounded-full bg-[var(--negative)]" />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
