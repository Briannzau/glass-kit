// Where every tile goes, at any size, with no empty space between them.
//
// Tiles keep their order and take the size they were given. The page fills like a wall: find the
// lowest open stretch, lay the next tiles along it until it is full, repeat. Space too small for the
// next tile goes to the tiles already there. So a page never shows a hole: not at the end of a row,
// not under a short tile, not at the bottom.
// Pure functions: the same input always gives the same page, on a server or in a browser.

export const COLUMNS = 12
// Sizes are measured in columns and rows, but a tile can be any fraction of them: widths move in
// half columns and heights in sixteenths of a row, about ten pixels. Close enough to feel free.
export const COL_STEP = 2
export const ROW_STEP = 16
export const MIN_COLS = 2
export const MIN_ROWS = 0.5
export const MAX_ROWS = 8

export interface Sized {
  id: string
  cols: number
  rows: number
  // The height is what the content needs, so lining up with a neighbor never cuts it.
  fit?: boolean
}

// A tile on the page, in steps: x and w in half columns, y and h in sixteenths of a row.
export interface Placed {
  id: string
  x: number
  y: number
  w: number
  h: number
}

export interface Packed {
  tiles: Placed[]
  // Height of the page, in row steps.
  height: number
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export const roundCols = (n: number, max = COLUMNS) => clamp(Math.round(n * COL_STEP) / COL_STEP, Math.min(MIN_COLS, max), max)
export const roundRows = (n: number) => clamp(Math.round(n * ROW_STEP) / ROW_STEP, MIN_ROWS, MAX_ROWS)

const beside = (a: Placed, b: Placed) => a.y < b.y + b.h && b.y < a.y + a.h
const heightOf = (tiles: Placed[]) => tiles.reduce((h, t) => Math.max(h, t.y + t.h), 0)
export const isFull = ({ tiles, height }: Packed, columns = COLUMNS) => tiles.reduce((area, t) => area + t.w * t.h, 0) === columns * COL_STEP * height

// Bottoms this close to a neighbor's line up with it, so edges meet instead of nearly meeting.
const SNAP = 3
// How far a tile may be squeezed to finish a line it almost fits.
const SQUEEZE = 0.8
// Under the tile being sized, tiles give way more, so it keeps the height it was given.
const HELD_SQUEEZE = 0.5

interface Slot { id: string; w: number; h: number; fit?: boolean }

// Makes a line exactly as wide as its stretch. The tile being sized keeps its width while others can give or take.
function justify(line: Slot[], width: number, held?: string) {
  let left = width - line.reduce((sum, t) => sum + t.w, 0)
  if (left === 0) return
  const free = line.filter((t) => t.id !== held)
  const some = free.length > 0 ? free : line
  const total = some.reduce((sum, t) => sum + t.w, 0)
  const extra = left
  some.forEach((t, i) => {
    const share = i === some.length - 1 ? left : Math.round((t.w / total) * extra)
    t.w += share
    left -= share
  })
}

interface PackOptions { columns?: number; held?: string }

// How far a page is from the sizes that were asked for. Extra height is empty space inside a tile,
// so one tile stretched a lot costs more than several stretched a little.
function strain(items: Sized[], { tiles }: Packed, held?: string) {
  const at = new Map(tiles.map((t) => [t.id, t]))
  return items.reduce((sum, item) => {
    const t = at.get(item.id)!
    const taller = t.h - Math.round(item.rows * ROW_STEP)
    const wider = Math.abs(t.w - item.cols * COL_STEP)
    return sum + (t.w * taller * taller + 16 * wider * wider * t.h) * (item.id === held ? 20 : 1)
  }, 0)
}

// Lays the page out, then sees whether ending some lines level leaves less empty space inside tiles.
export function pack(items: Sized[], options: PackOptions = {}): Packed {
  let level = new Set<number>()
  let best = lay(items, options, level)
  let cost = strain(items, best, options.held)
  for (let line = 0; cost > 0 && line < Math.min(best.lines, 16); line++) {
    const next = new Set(level)
    if (!next.delete(line)) next.add(line)
    const other = lay(items, options, next)
    const otherCost = strain(items, other, options.held)
    if (otherCost < cost) [level, best, cost] = [next, other, otherCost]
  }
  return { tiles: best.tiles, height: best.height }
}

function lay(items: Sized[], { columns = COLUMNS, held }: PackOptions, level: Set<number>): Packed & { lines: number } {
  const width = columns * COL_STEP
  const least = Math.min(MIN_COLS * COL_STEP, width)
  const waiting: Slot[] = items.map((i) => ({ id: i.id, w: clamp(Math.round(i.cols * COL_STEP), least, width), h: Math.max(1, Math.round(i.rows * ROW_STEP)), fit: i.fit }))
  const placed: Placed[] = []
  let lines = 0
  // The open bottom of the page, left to right. Every stretch is made of whole tile bottoms.
  let floor: Array<{ x: number; w: number; y: number; above: Placed[] }> = [{ x: 0, w: width, y: 0, above: [] }]

  const join = () => {
    floor = floor.reduce<typeof floor>((out, f) => {
      const last = out.at(-1)
      if (last && last.y === f.y) { last.w += f.w; last.above.push(...f.above) } else out.push(f)
      return out
    }, [])
  }

  while (waiting.length > 0) {
    const n = floor.reduce((low, f, i) => (f.y < floor[low].y ? i : low), 0)
    const open = floor[n]
    const walls = [floor[n - 1], floor[n + 1]].filter((f) => f !== undefined)
    const first = waiting[0]
    const bend = open.above.some((t) => t.id === held) ? HELD_SQUEEZE : SQUEEZE
    if (first.w > open.w && walls.length > 0 && (open.w < first.w * bend || open.w < least)) {
      // Too narrow for what comes next: the tiles above reach down to meet their neighbor.
      const to = Math.min(...walls.map((f) => f.y))
      for (const t of open.above) t.h += to - open.y
      open.y = to
      join()
      continue
    }
    const line: Slot[] = []
    let used = 0
    while (waiting.length > 0 && (line.length === 0 || used + waiting[0].w <= open.w)) {
      const t = waiting.shift()!
      line.push(t)
      used += t.w
    }
    // One more tile goes in when squeezing it in bends the line less than stretching it out.
    const next = waiting[0]
    const over = next ? used + next.w - open.w : 0
    if (next && used < open.w && over < open.w - used && (used + next.w) * SQUEEZE <= open.w && [...line, next].every((t) => t.w * SQUEEZE >= least)) line.push(waiting.shift()!)
    // Beside the tile being sized, the next one takes whatever room it was given.
    else if (next && line.some((t) => t.id === held) && open.w - used >= least) line.push({ ...waiting.shift()!, w: open.w - used })
    justify(line, open.w, held)
    const tallest = level.has(lines++) ? Math.max(...line.map((t) => t.h)) : 0
    let x = open.x
    const laid = line.map((t) => {
      const bottom = open.y + Math.max(t.h, tallest)
      const edge = [...walls.map((f) => f.y), ...line.filter((o) => o !== t && (o.id === held || o.h > t.h)).map((o) => open.y + o.h)]
        .filter((y) => y > open.y && Math.abs(y - bottom) <= SNAP && !(t.fit && y < bottom))
        .sort((a, b) => Math.abs(a - bottom) - Math.abs(b - bottom))[0]
      const tile: Placed = { id: t.id, x, y: open.y, w: t.w, h: (edge ?? bottom) - open.y }
      x += t.w
      return tile
    })
    placed.push(...laid)
    floor.splice(n, 1, ...laid.map((t) => ({ x: t.x, w: t.w, y: t.y + t.h, above: [t] })))
    join()
  }
  const height = heightOf(placed)
  for (const f of floor) for (const t of f.above) t.h += height - f.y
  return { tiles: placed, height, lines }
}

// The sizes as drawn, so the next change starts from what is on screen.
export const drawnSizes = <T extends Sized>(items: T[], packed: Packed): T[] =>
  items.map((item) => {
    const t = packed.tiles.find((p) => p.id === item.id)
    return t ? { ...item, cols: t.w / COL_STEP, rows: t.h / ROW_STEP } : item
  })

// Sizes one tile. The edge it shares with its neighbors moves with it, so a wider tile makes the one
// beside it narrower instead of pushing it to the next line. Against the right side of the page the
// shared edge is the one on its left. A neighbor that would get too narrow moves down instead.
export function sizeTile<T extends Sized>(items: T[], id: string, size: { cols?: number; rows?: number }): T[] {
  const packed = pack(items)
  const drawn = drawnSizes(items, packed)
  const me = packed.tiles.find((t) => t.id === id)
  if (!me) return items
  const cols = roundCols(size.cols ?? me.w / COL_STEP)
  // A tile that fits a long list can be taller than anyone may drag it.
  const rows = size.rows === undefined ? me.h / ROW_STEP : roundRows(size.rows)
  const delta = cols - me.w / COL_STEP
  const atEdge = me.x + me.w >= COLUMNS * COL_STEP
  const next = packed.tiles.filter((t) => t.id !== id && beside(t, me) && (atEdge ? t.x + t.w === me.x : t.x === me.x + me.w))
  const share = delta !== 0 && next.length > 0 && next.every((t) => t.w / COL_STEP - delta >= MIN_COLS)
  const sharing = new Set(share ? next.map((t) => t.id) : [])
  const sized = drawn.map((item) => (item.id === id ? { ...item, cols, rows } : sharing.has(item.id) ? { ...item, cols: item.cols - delta } : item))
  // Made shorter with nothing to slide in underneath: the tiles level with it come up too.
  const after = pack(sized, { held: id }).tiles.find((t) => t.id === id)!
  if (rows * ROW_STEP >= me.h || after.h <= rows * ROW_STEP + SNAP) return sized
  const level = new Map(packed.tiles.filter((t) => t.y + t.h === me.y + me.h).map((t) => [t.id, t.h / ROW_STEP - (me.h / ROW_STEP - rows)]))
  return sized.map((item) => (item.id !== id && level.has(item.id) ? { ...item, rows: Math.max(MIN_ROWS, level.get(item.id)!) } : item))
}
