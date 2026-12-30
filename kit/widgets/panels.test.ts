import { describe, expect, it } from 'vitest'
import { arrangePanels, normalizePanels } from './panels'

const panels = [{ id: 'a', title: 'A', cols: 8 }, { id: 'b', title: 'B', cols: 4, rows: 2 }, { id: 'c', title: 'C', cols: 6 }]

describe('panel arrangements', () => {
  it('uses the page as designed until something is saved', () => {
    expect(arrangePanels(panels, null).map((t) => [t.id, t.cols, t.fit])).toEqual([['a', 8, true], ['b', 4, false], ['c', 6, true]])
  })
  it('puts saved order and sizes first, new panels in their place, and drops old ones', () => {
    const saved = [{ id: 'gone', cols: 4 }, { id: 'c', cols: 5.5, rows: 3 }, { id: 'a', cols: 6 }]
    expect(arrangePanels(panels, saved).map((t) => [t.id, t.cols, t.rows, t.fit])).toEqual([['c', 5.5, 3, false], ['a', 6, 2, true], ['b', 4, 2, false]])
  })
  it('repairs what it reads', () => {
    expect(normalizePanels('x')).toBeNull()
    expect(normalizePanels([{ id: 'a', cols: 99 }, { id: 'a', cols: 3 }, { id: 'a', cols: 4 }, { cols: 3 }, null])).toEqual([{ id: 'a', cols: 3 }])
    expect(normalizePanels([{ id: 'a', cols: 3.3, rows: 400 }])).toEqual([{ id: 'a', cols: 3.5 }])
  })
})
