import { describe, expect, it } from 'vitest'
import { layoutDay } from './calendar'

const ev = (id: string, time: string, end?: string) => ({ id, date: '2026-12-08', time, end, title: id })

describe('layoutDay', () => {
  it('drops all-day events and defaults a timed one to 30 minutes', () => {
    const out = layoutDay([ev('a', 'All day'), ev('b', '09:00')])
    expect(out.map((e) => [e.id, e.start, e.stop])).toEqual([['b', 540, 570]])
  })

  it('puts overlapping events side by side and leaves separate ones full width', () => {
    const out = layoutDay([ev('a', '13:00', '14:00'), ev('b', '13:30', '14:30'), ev('c', '16:00', '17:00')])
    const by = Object.fromEntries(out.map((e) => [e.id, e]))
    expect([by.a.lane, by.b.lane]).toEqual([0, 1])
    expect([by.a.lanes, by.b.lanes, by.c.lanes]).toEqual([2, 2, 1])
  })

  it('reuses a lane once it is free inside the same overlap group', () => {
    const out = layoutDay([ev('a', '09:00', '12:00'), ev('b', '09:00', '10:00'), ev('c', '10:30', '11:00')])
    const by = Object.fromEntries(out.map((e) => [e.id, e]))
    expect(by.c.lane).toBe(1)
    expect(by.a.lanes).toBe(2)
  })
})
