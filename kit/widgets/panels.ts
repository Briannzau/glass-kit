// Puts a saved arrangement on a page's panels. Pure: safe on a server.
import { COLUMNS, MAX_ROWS, MIN_COLS, MIN_ROWS, roundCols, roundRows } from './pack'

export interface PanelSize {
  id: string
  cols: number
  // Left out when the panel fits its content.
  rows?: number
}

const inRange = (n: unknown, lo: number, hi: number): n is number => typeof n === 'number' && n >= lo && n <= hi

// Anything read from storage goes through here first.
export function normalizePanels(input: unknown): PanelSize[] | null {
  if (!Array.isArray(input)) return null
  const seen = new Set<string>()
  const out = input
    .filter((i): i is PanelSize => !!i && typeof i === 'object' && typeof i.id === 'string' && i.id.length > 0 && i.id.length <= 64 && inRange(i.cols, MIN_COLS, COLUMNS))
    .filter((i) => !seen.has(i.id) && (seen.add(i.id), true))
    .slice(0, 40)
    .map((i) => ({ id: i.id, cols: roundCols(i.cols), ...(inRange(i.rows, MIN_ROWS, MAX_ROWS) ? { rows: roundRows(i.rows) } : {}) }))
  return out.length > 0 ? out : null
}

// The saved order and sizes first. A panel the page gained since then keeps its own size and comes
// after the one it follows by default; one the page no longer has is left out.
export function arrangePanels(panels: Array<{ id: string; title: string; cols: number; rows?: number }>, saved: unknown) {
  const sizes = normalizePanels(saved) ?? []
  const byId = new Map(panels.map((p) => [p.id, p]))
  const order = sizes.filter((s) => byId.has(s.id)).map((s) => s.id)
  panels.forEach((p, i) => {
    if (!order.includes(p.id)) order.splice(i === 0 ? 0 : order.indexOf(panels[i - 1].id) + 1, 0, p.id)
  })
  return order.map((id) => {
    const p = byId.get(id)!
    const size = sizes.find((s) => s.id === id)
    const rows = size ? size.rows : p.rows
    return { id, title: p.title, cols: size?.cols ?? p.cols, rows: rows ?? 2, ...(rows === undefined ? { fit: true } : { fit: false }) }
  })
}
