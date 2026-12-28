import { describe, expect, it } from 'vitest'
import { inferColumns, labelOf, suggestTiles } from './schema'
import { bucketByTime, groupBy, tilesFromData } from './from-data'

const opps = [
  { id: 'o1', name: 'Acme renewal', amount: 42000, stage: 'Stage 2', owner: 'Ana', close_date: '2026-11-03', win_rate: 0.4 },
  { id: 'o2', name: 'Globex new', amount: 18000, stage: 'Stage 1', owner: 'Ben', close_date: '2026-11-20', win_rate: 0.2 },
  { id: 'o3', name: 'Initech', amount: 30000, stage: 'Stage 3', owner: 'Ana', close_date: '2026-12-02', win_rate: 0.6 },
  { id: 'o4', name: 'Umbrella', amount: 9000, stage: 'Stage 1', owner: 'Cy', close_date: '2026-12-15', win_rate: 0.1 },
]

describe('inferColumns', () => {
  it('reads types from names and values', () => {
    const cols = Object.fromEntries(inferColumns(opps).map((c) => [c.name, c.type]))
    expect(cols).toMatchObject({ id: 'id', amount: 'currency', close_date: 'date', win_rate: 'percent', stage: 'category', owner: 'category', name: 'text' })
  })
})

describe('suggestTiles', () => {
  const tables = [{ name: 'opportunities', columns: inferColumns(opps) }]
  const kinds = suggestTiles(tables).map((s) => `${s.kind}:${Object.values(s.fields).join(',')}`)

  it('offers a number and a trend per measure, a breakdown per category, a funnel for the stage', () => {
    expect(kinds).toContain('metric:amount,close_date')
    expect(kinds).toContain('trend:amount,close_date')
    expect(kinds).toContain('breakdown:owner,amount')
    expect(kinds).toContain('funnel:stage,amount')
    expect(kinds).toContain('scatter:amount,win_rate,name')
    expect(kinds).toContain('list:close_date,name,amount')
  })

  it('suggests a calendar and a map only when the columns are there', () => {
    expect(kinds.some((k) => k.startsWith('calendar'))).toBe(false)
    const events = [{ name: 'events', columns: [{ name: 'date', type: 'date' as const }, { name: 'start', type: 'time' as const }, { name: 'ends', type: 'time' as const }, { name: 'title', type: 'text' as const }, { name: 'lat', type: 'lat' as const }, { name: 'lon', type: 'lon' as const }] }]
    const got = suggestTiles(events).map((s) => s.kind)
    expect(got).toContain('calendar')
    expect(got).toContain('map')
    expect(suggestTiles(events).find((s) => s.kind === 'calendar')!.fields).toEqual({ date: 'date', title: 'title', time: 'start', end: 'ends' })
  })

  it('names things in plain words', () => {
    expect(labelOf({ name: 'close_date' })).toBe('Close date')
    expect(labelOf({ name: 'ownerId' })).toBe('Owner')
  })
})

describe('tilesFromData', () => {
  it('builds widgets with the real aggregates', () => {
    const tables = [{ name: 'opportunities', label: 'Opportunities', columns: inferColumns(opps) }]
    const defs = tilesFromData(tables, { opportunities: opps })
    expect(defs.every((d) => /^[a-z0-9][a-z0-9-]{0,31}$/.test(d.id))).toBe(true)
    const metric = defs.find((d) => d.id.startsWith('opportunities-metric') && d.title === 'Amount')!
    expect(metric.category).toBe('Opportunities')
    expect((metric.data as { value: number }).value).toBe(99000)
    const funnel = defs.find((d) => d.id.startsWith('opportunities-funnel'))!
    expect((funnel.data as { stages: Array<{ label: string; value: number }> }).stages[0]).toEqual({ label: 'Stage 1', value: 99000 })
  })

  it('buckets by month for long spans and groups in a given order', () => {
    expect(bucketByTime(opps, 'close_date', undefined).map((p) => p.x)).toEqual(['2026-11-03', '2026-11-20', '2026-12-02', '2026-12-15'])
    expect(groupBy(opps, 'stage', undefined, ['Stage 1', 'Stage 2', 'Stage 3']).map((p) => p.value)).toEqual([2, 1, 1])
  })
})
