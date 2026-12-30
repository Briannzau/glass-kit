import { describe, expect, it } from 'vitest'
import { COL_STEP, drawnSizes, isFull, MIN_COLS, pack, roundCols, roundRows, ROW_STEP, sizeTile, type Placed, type Sized } from './pack'

const tile = (id: string, cols: number, rows: number): Sized => ({ id, cols, rows })
const at = (tiles: Placed[], id: string) => { const t = tiles.find((p) => p.id === id)!; return [t.x / COL_STEP, t.y / ROW_STEP, t.w / COL_STEP, t.h / ROW_STEP] }
const overlaps = (tiles: Placed[]) => tiles.some((a, i) => tiles.slice(i + 1).some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h))

// Small repeatable random numbers.
const seeded = (seed: number) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9), ((seed ^ (seed >>> 13)) >>> 0) / 2 ** 32)
const randomPage = (seed: number): Sized[] => {
  const next = seeded(seed)
  return Array.from({ length: 1 + Math.floor(next() * 16) }, (_, i) => tile(`t${i}`, MIN_COLS + Math.floor(next() * 21) / 2, 0.5 + Math.floor(next() * 56) / 16))
}

describe('pack', () => {
  it('leaves rows that already add up exactly as they are', () => {
    const { tiles, height } = pack([tile('a', 8, 2), tile('b', 4, 2), tile('c', 4, 1), tile('d', 4, 1), tile('e', 4, 1)])
    expect(['a', 'b', 'c', 'd', 'e'].map((id) => at(tiles, id))).toEqual([[0, 0, 8, 2], [8, 0, 4, 2], [0, 2, 4, 1], [4, 2, 4, 1], [8, 2, 4, 1]])
    expect(height).toBe(3 * ROW_STEP)
  })
  it('gives the end of a short row to the tiles beside it', () => {
    expect(at(pack([tile('a', 8, 1), tile('b', 3, 1)]).tiles, 'b')).toEqual([8.5, 0, 3.5, 1])
  })
  it('lifts the next tile into the space under a short one', () => {
    const { tiles } = pack([tile('a', 6, 1), tile('b', 6, 2), tile('c', 6, 1)])
    expect(at(tiles, 'c')).toEqual([0, 1, 6, 1])
  })
  it('never shows a hole or an overlap, whatever the sizes', () => {
    for (let seed = 1; seed <= 1500; seed++) {
      const items = randomPage(seed)
      for (const columns of [12, 6]) {
        const packed = pack(items, { columns })
        expect(packed.tiles.map((t) => t.id)).toEqual(items.map((i) => i.id))
        if (!isFull(packed, columns) || overlaps(packed.tiles)) throw new Error(`Page ${seed} at ${columns} columns: ${JSON.stringify(items)}`)
      }
    }
  })
  it('draws the same page again from the sizes it drew', () => {
    let same = 0
    for (let seed = 1; seed <= 500; seed++) {
      const items = randomPage(seed)
      const first = pack(items)
      if (JSON.stringify(pack(drawnSizes(items, first))) === JSON.stringify(first)) same++
    }
    expect(same).toBeGreaterThan(495)
  })
})

describe('sizeTile', () => {
  const row = [tile('a', 8, 2), tile('b', 4, 2)]
  const sizes = (items: Sized[]) => items.map((i) => i.cols)
  it('moves the edge two tiles share', () => {
    expect(sizes(sizeTile(row, 'a', { cols: 6 }))).toEqual([6, 6])
    expect(sizes(sizeTile(row, 'a', { cols: 9.5 }))).toEqual([9.5, 2.5])
  })
  it('uses the left edge for a tile on the right side', () => {
    expect(sizes(sizeTile(row, 'b', { cols: 5 }))).toEqual([7, 5])
  })
  it('lets a neighbor drop to the next line when it would get too narrow', () => {
    expect(sizes(sizeTile(row, 'a', { cols: 11 }))).toEqual([11, 4])
  })
  it('gives a tile the size you drag it to, and stays full around it', () => {
    const sizesOf = [3, 4, 4, 4, 6, 6, 8, 12]
    for (const [cols, rows] of [[1, 0], [-2, 0], [0, 0.5], [0, -1], [1.5, 0.5]]) {
      let kept = 0
      for (let seed = 1; seed <= 300; seed++) {
        const next = seeded(seed)
        const items = Array.from({ length: 5 + Math.floor(next() * 8) }, (_, i) => tile(`t${i}`, sizesOf[Math.floor(next() * 8)], 1 + Math.floor(next() * 3)))
        const id = items[seed % items.length].id
        const [, , w, h] = at(pack(items).tiles, id)
        const size = { cols: roundCols(w + cols), rows: roundRows(h + rows) }
        const packed = pack(sizeTile(items, id, size), { held: id })
        expect(isFull(packed)).toBe(true)
        const [, , toW, toH] = at(packed.tiles, id)
        if (Math.abs(toW - size.cols) <= 0.25 && Math.abs(toH - size.rows) <= 0.25) kept++
      }
      // The rest hit the side of the page, or have nothing after them to take the space.
      expect(kept / 300).toBeGreaterThan(0.75)
    }
  })
})

describe('tiles that fit their content', () => {
  it('are never cut shorter to line up with a neighbor', () => {
    const page = [
      { id: 'list', cols: 7, rows: 1.5, fit: true },
      { id: 'calendar', cols: 5, rows: 2.25, fit: true },
      { id: 'note', cols: 7, rows: 0.875, fit: true },
    ]
    const { tiles } = pack(page)
    for (const tile of page) expect(tiles.find((t) => t.id === tile.id)!.h).toBeGreaterThanOrEqual(tile.rows * ROW_STEP)
  })
})
