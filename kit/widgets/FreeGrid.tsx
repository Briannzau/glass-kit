'use client'

// Tiles you size and arrange freely, with no empty space between them. Drag an edge or a corner and
// the neighbors give or take the room; drag a tile and the rest close up around it. WidgetGrid is
// this plus the widget registry; use it directly for any page made of panels.

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useMotionValue, type MotionValue } from 'motion/react'
import { useTheme } from '../components/theme/ThemeProvider'
import { GripVertical } from '../components/icons'
import { cn } from '../lib/cn'
import { COL_STEP, COLUMNS, drawnSizes, pack, ROW_STEP, roundRows, sizeTile, type Packed, type Placed, type Sized } from './pack'

export interface FreeTile extends Sized {
  title: string
}

// Quick picks for a tile's size. "Full" keeps the height; "fit" makes it as tall as its content.
export const SIZES = [
  { id: 'small', label: 'Small', cols: 3, rows: 1 },
  { id: 'medium', label: 'Medium', cols: 4, rows: 2 },
  { id: 'large', label: 'Large', cols: 8, rows: 3 },
] as const

export interface TileControls {
  // The size on screen, which can be a little more than was asked for when a neighbor needs filling.
  cols: number
  rows: number
  resize: (size: { cols?: number; rows?: number }) => void
  fit: () => void
}

const TileContext = createContext<TileControls | null>(null)
// Inside a tile: its size on screen, and how to change it.
export const useTile = () => useContext(TileContext)

const TABLET = 6
const shareOfTablet = (cols: number) => (cols >= 6 ? TABLET : TABLET / 2)
// Heights on phones, where tiles stack at their own height. Floors keep charts usable.
const phoneFloor = (rows: number) => (rows < 1.5 ? 'min-h-32' : rows < 2.5 ? 'min-h-72' : 'min-h-96')
const line = (start: number, span: number) => `${start + 1} / span ${span}`

// Phones: small tiles pair up two across. One without a partner takes the whole row.
function phonePairs(tiles: Sized[]) {
  const half = new Set<string>()
  for (let i = 0; i < tiles.length - 1; i++) {
    const [a, b] = [tiles[i], tiles[i + 1]]
    if ([a, b].every((t) => t.cols <= 4 && t.rows < 1.5)) {
      half.add(a.id).add(b.id)
      i++
    }
  }
  return half
}

type Edge = 'x' | 'y' | 'xy'

interface FreeGridProps<T extends FreeTile> {
  tiles: T[]
  // Gets the tiles in their new order and sizes, once per change.
  onChange: (next: T[]) => void
  children: (tile: T, index: number) => React.ReactNode
  // Shows the move and resize handles. Edges can be dragged either way.
  editing?: boolean
  // False for pages nobody can rearrange.
  resizable?: boolean
  className?: string
  // Screen readers hear what changed.
  onAnnounce?: (message: string) => void
}

export default function FreeGrid<T extends FreeTile>({ tiles, onChange, children, editing = false, resizable = true, className, onAnnounce }: FreeGridProps<T>) {
  const { theme, reducedMotion } = useTheme()
  const motionOn = theme.motion.preset !== 'off' && !(reducedMotion && !theme.motion.overrideReducedMotion)
  const gridRef = useRef<HTMLDivElement>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  // While an edge is dragged: the sizes under the pointer, saved on release.
  const [sizing, setSizing] = useState<{ id: string; tiles: T[] } | null>(null)

  const shown = sizing?.tiles ?? tiles
  const held = sizing?.id
  const desktop = useMemo(() => pack(shown, { held }), [shown, held])
  const tablet = useMemo(() => pack(shown.map((t) => ({ ...t, cols: shareOfTablet(t.cols) })), { columns: TABLET }), [shown])
  const pairs = useMemo(() => phonePairs(shown), [shown])
  const drawn = useMemo(() => new Map(drawnSizes(shown, desktop).map((t) => [t.id, t])), [shown, desktop])

  const latest = useRef({ tiles, onChange, onAnnounce, desktop })
  useLayoutEffect(() => {
    latest.current = { tiles, onChange, onAnnounce, desktop }
  })

  const tileEl = (id: string) => gridRef.current?.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`) ?? null

  const resize = useCallback((id: string, size: { cols?: number; rows?: number }) => {
    const { tiles, onChange, onAnnounce } = latest.current
    const sized = sizeTile(tiles, id, size)
    const next = drawnSizes(sized, pack(sized, { held: id }))
    const now = next.find((t) => t.id === id)
    onChange(next)
    if (now) onAnnounce?.(`${now.title}: ${now.cols} of ${COLUMNS} columns, ${now.rows} rows`)
  }, [])

  const fit = useCallback(
    (id: string) => {
      const rows = contentRows(gridRef.current?.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`) ?? null)
      if (rows) resize(id, { rows })
    },
    [resize]
  )

  // Tiles that changed place glide there. While an edge is dragged only the ones that moved far do,
  // so a neighbor's edge stays on the pointer.
  const slots = useRef(new Map<string, { x: number; y: number }>())
  useLayoutEffect(() => {
    const before = slots.current
    slots.current = new Map()
    for (const el of gridRef.current?.querySelectorAll<HTMLElement>('[data-tile-id]') ?? []) {
      const id = el.dataset.tileId!
      const now = { x: el.offsetLeft, y: el.offsetTop }
      slots.current.set(id, now)
      const from = before.get(id)
      if (!from || !motionOn || id === dragId || id === held) continue
      const [dx, dy] = [from.x - now.x, from.y - now.y]
      if (Math.hypot(dx, dy) < (held ? 80 : 1)) continue
      // Cut short by the next change, a glide carries on from where the tile is.
      const running = el.getAnimations().find((a) => a.id === 'glide')
      const at = running ? new DOMMatrix(getComputedStyle(el).transform) : null
      running?.cancel()
      el.animate([{ transform: `translate(${dx + (at?.e ?? 0)}px, ${dy + (at?.f ?? 0)}px)` }, { transform: 'none' }], { id: 'glide', duration: 260, easing: 'cubic-bezier(.65,0,.35,1)' })
    }
  }, [desktop, motionOn, dragId, held])

  const startResize = (id: string, edge: Edge, side: 1 | -1) => (e: React.PointerEvent) => {
    const grid = gridRef.current
    if (e.button !== 0 || !grid) return
    e.preventDefault()
    e.stopPropagation()
    const from = { x: e.clientX, y: e.clientY, top: window.scrollY }
    const start = drawn.get(id)
    if (!start) return
    const colWidth = grid.getBoundingClientRect().width / COLUMNS
    const rowHeight = parseFloat(getComputedStyle(grid).gridAutoRows) * ROW_STEP
    const base = latest.current.tiles
    let next = base
    let last = ''
    const cursor = edge === 'x' ? 'ew-resize' : edge === 'y' ? 'ns-resize' : side === 1 ? 'nwse-resize' : 'nesw-resize'
    document.documentElement.style.cursor = cursor
    document.documentElement.style.userSelect = 'none'
    const onMove = (ev: PointerEvent) => {
      const cols = edge === 'y' ? undefined : Math.round((start.cols + (side * (ev.clientX - from.x)) / colWidth) * COL_STEP) / COL_STEP
      const rows = edge === 'x' ? undefined : roundRows(start.rows + (ev.clientY - from.y + window.scrollY - from.top) / rowHeight)
      if (`${cols} ${rows}` === last) return
      last = `${cols} ${rows}`
      next = sizeTile(base, id, { cols, rows })
      setSizing({ id, tiles: next })
    }
    const stop = (save: boolean) => () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.cursor = ''
      document.documentElement.style.userSelect = ''
      setSizing(null)
      // What is on screen is what is saved.
      if (save && next !== base) latest.current.onChange(drawnSizes(next, pack(next, { held: id })))
    }
    const onUp = stop(true)
    const onCancel = stop(false)
    const onKey = (ev: KeyboardEvent) => ev.key === 'Escape' && onCancel()
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKey)
  }

  const move = (id: string, to: number) => {
    const { tiles, onChange, onAnnounce } = latest.current
    const from = tiles.findIndex((t) => t.id === id)
    const target = Math.max(0, Math.min(tiles.length - 1, to))
    if (from < 0 || target === from) return
    const next = [...tiles]
    const [tile] = next.splice(from, 1)
    next.splice(target, 0, tile)
    latest.current.tiles = next
    onChange(next)
    onAnnounce?.(`${tile.title} moved to position ${target + 1} of ${next.length}`)
  }

  // Like rearranging a phone home screen: the tile lifts and follows the pointer, and the others
  // close up around the place it would take. On release it settles in.
  const dragX = useMotionValue(0)
  const dragY = useMotionValue(0)
  const pointer = useRef<{ x: number; y: number; grabX: number; grabY: number } | null>(null)
  // Offsets that put the dragged tile under the pointer, measured from its slot (offsetLeft/Top ignore transforms).
  const follow = useCallback(
    (id: string) => {
      const p = pointer.current
      const grid = gridRef.current
      const el = grid?.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`)
      if (!p || !grid || !el) return
      const g = grid.getBoundingClientRect()
      dragX.set(p.x - g.left - Math.min(p.grabX, el.offsetWidth) - el.offsetLeft)
      dragY.set(p.y - g.top - Math.min(p.grabY, el.offsetHeight) - el.offsetTop)
    },
    [dragX, dragY]
  )
  // When the order changes under the pointer, the slot moved: re-aim so the tile stays put.
  useLayoutEffect(() => {
    if (dragId) follow(dragId)
  }, [tiles, dragId, follow])

  const startDrag = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const r = tileEl(id)?.getBoundingClientRect()
    pointer.current = { x: e.clientX, y: e.clientY, grabX: r ? e.clientX - r.left : 0, grabY: r ? e.clientY - r.top : 0 }
    dragX.set(0)
    dragY.set(0)
    setDragId(id)
    let lastSwap = 0
    const onMovePointer = (ev: PointerEvent) => {
      if (!pointer.current) return
      pointer.current = { ...pointer.current, x: ev.clientX, y: ev.clientY }
      follow(id)
      // The dragged tile ignores the pointer, so this finds the tile underneath it.
      const target = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-tile-id]')
      const over = target?.dataset.tileId
      if (!over || over === id || performance.now() - lastSwap < 120) return
      // Swap only past the middle of the tile underneath, so it doesn't flicker at the edge.
      const tr = target.getBoundingClientRect()
      const order = latest.current.tiles
      const from = order.findIndex((t) => t.id === id)
      const to = order.findIndex((t) => t.id === over)
      if (to < 0) return
      const past = to > from ? ev.clientX > tr.left + tr.width * 0.35 || ev.clientY > tr.top + tr.height * 0.35 : ev.clientX < tr.right - tr.width * 0.35 || ev.clientY < tr.bottom - tr.height * 0.35
      if (!past) return
      lastSwap = performance.now()
      move(id, to)
    }
    const onUp = () => {
      pointer.current = null
      window.removeEventListener('pointermove', onMovePointer)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      // Settle into the slot, then hand the tile back to layout animation.
      const settle = motionOn ? { type: 'spring' as const, stiffness: 500, damping: 40 } : { duration: 0 }
      Promise.all([animate(dragX, 0, settle).finished, animate(dragY, 0, settle).finished]).then(() => setDragId((cur) => (cur === id ? null : cur)))
    }
    window.addEventListener('pointermove', onMovePointer)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  return (
    // Tiles carry the gap below them, so heights can move in fine steps; the last gap is taken back here.
    <div
      ref={gridRef}
      className={cn(
        'relative grid grid-cols-2 gap-[calc(var(--gap)*0.7)] md:mb-[calc(var(--gap)*-1)] md:auto-rows-[calc((9.5rem+var(--gap))/16)] md:grid-cols-12 md:gap-x-[var(--gap)] md:gap-y-0 lg:grid-cols-24',
        className
      )}
    >
      {shown.map((tile, index) => (
        <TileFrame
          key={tile.id}
          tile={drawn.get(tile.id) ?? tile}
          index={index}
          count={shown.length}
          at={place(desktop, tile.id)}
          tabletAt={place(tablet, tile.id)}
          half={pairs.has(tile.id)}
          editing={editing}
          resizable={resizable}
          sizing={held === tile.id}
          dragging={dragId === tile.id}
          drag={dragId === tile.id ? { x: dragX, y: dragY } : undefined}
          onDragStart={startDrag(tile.id)}
          onResizeStart={(edge, side) => startResize(tile.id, edge, side)}
          onMove={(to) => move(tile.id, to)}
          resize={resize}
          fit={fit}
        >
          {children(drawn.get(tile.id) ?? tile, index)}
        </TileFrame>
      ))}
    </div>
  )
}

const place = (packed: Packed, id: string) => packed.tiles.find((t) => t.id === id)!

// How tall a tile would be if it only held its content, in rows.
function contentRows(el: HTMLElement | null): number | null {
  const card = el?.firstElementChild as HTMLElement | null
  if (!el || !card) return null
  const gap = parseFloat(getComputedStyle(el).paddingBottom)
  const row = parseFloat(getComputedStyle(el.parentElement!).gridAutoRows) * ROW_STEP
  const before = card.style.cssText
  card.style.cssText = `${before};height:auto;min-height:0`
  const height = card.offsetHeight
  card.style.cssText = before
  // Charts take whatever height they get, so there is nothing to measure: keep them readable.
  const stretches = card.querySelector('canvas, svg[preserveAspectRatio="none"], [data-stretch]')
  return row > 0 ? Math.max(stretches ? 1 : 0, Math.ceil(((height + gap) / row) * ROW_STEP) / ROW_STEP) : null
}

interface TileFrameProps {
  tile: FreeTile
  index: number
  count: number
  at: Placed
  tabletAt: Placed
  half: boolean
  editing: boolean
  resizable: boolean
  sizing: boolean
  dragging: boolean
  drag?: { x: MotionValue<number>; y: MotionValue<number> }
  onDragStart: (e: React.PointerEvent) => void
  onResizeStart: (edge: Edge, side: 1 | -1) => (e: React.PointerEvent) => void
  onMove: (to: number) => void
  resize: (id: string, size: { cols?: number; rows?: number }) => void
  fit: (id: string) => void
  children: React.ReactNode
}

function TileFrame({ tile, index, count, at, tabletAt, half, editing, resizable, sizing, dragging, drag, onDragStart, onResizeStart, onMove, resize, fit, children }: TileFrameProps) {
  const { id, title, cols, rows } = tile
  const controls = useMemo<TileControls>(() => ({ cols, rows, resize: (size) => resize(id, size), fit: () => fit(id) }), [cols, rows, id, resize, fit])
  // Against the right side of the page the edge you can move is the left one.
  const side = at.x > 0 && at.x + at.w >= COLUMNS * COL_STEP ? -1 : 1

  const moveKey = (e: React.KeyboardEvent) => {
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0
    if (!delta) return
    e.preventDefault()
    onMove(index + delta)
  }
  const sizeKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: { cols: cols - 1 }, ArrowRight: { cols: cols + 1 }, ArrowUp: { rows: rows - 0.25 }, ArrowDown: { rows: rows + 0.25 } }[e.key]
    if (!step) return
    e.preventDefault()
    resize(id, step)
  }
  const visible = sizing || editing ? 'opacity-100' : 'opacity-0 group-hover/handle:opacity-100'
  const bar = cn('rounded-full bg-accent-1 shadow transition-opacity duration-150', visible)

  return (
    <motion.div
      data-tile-id={id}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      style={{
        ...({ '--col': line(at.x, at.w), '--row': line(at.y, at.h), '--col-md': line(tabletAt.x, tabletAt.w), '--row-md': line(tabletAt.y, tabletAt.h) } as React.CSSProperties),
        ...(dragging && drag ? { x: drag.x, y: drag.y, zIndex: 30 } : {}),
      }}
      animate={{ scale: dragging ? 1.02 : 1 }}
      className={cn(
        'relative min-w-0 md:min-h-0 md:pb-[var(--gap)] md:[grid-column:var(--col-md)] md:[grid-row:var(--row-md)] lg:[grid-column:var(--col)] lg:[grid-row:var(--row)]',
        half ? 'col-span-1' : 'col-span-2',
        phoneFloor(rows),
        dragging && 'pointer-events-none [&>*]:shadow-2xl',
        editing && !dragging && !sizing && 'animate-[glass-wiggle_0.35s_ease-in-out_infinite_alternate]'
      )}
    >
      <TileContext.Provider value={controls}>{children}</TileContext.Provider>
      {editing && (
        <button
          type="button"
          onPointerDown={onDragStart}
          onKeyDown={moveKey}
          aria-label={`Move ${title}, position ${index + 1} of ${count}. Drag, or use arrow keys.`}
          className="press absolute top-2 left-1/2 z-10 flex h-11 w-14 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full bg-[rgba(var(--accent-1-rgb),0.9)] text-white shadow-lg active:cursor-grabbing md:h-8"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}
      {resizable && (
        <>
          <span
            aria-hidden
            data-resize="width"
            onPointerDown={onResizeStart('x', side)}
            className={cn('group/handle absolute top-3 bottom-[calc(var(--gap)+1.25rem)] z-10 hidden w-3.5 cursor-ew-resize touch-none items-center justify-center lg:flex', side === 1 ? '-right-[calc(var(--gap)/2+7px)]' : '-left-[calc(var(--gap)/2+7px)]', at.w === COLUMNS * COL_STEP && '-right-1.5')}
          >
            <span className={cn(bar, 'h-12 max-h-full w-1')} />
          </span>
          <span
            aria-hidden
            data-resize="height"
            title="Drag to change the height. Double-click to fit the content."
            onPointerDown={onResizeStart('y', side)}
            onDoubleClick={() => fit(id)}
            className={cn('group/handle absolute bottom-[calc(var(--gap)/2-7px)] z-10 hidden h-3.5 cursor-ns-resize touch-none items-center justify-center lg:flex', side === 1 ? 'right-5 left-3' : 'right-3 left-5')}
          >
            <span className={cn(bar, 'h-1 w-12 max-w-full')} />
          </span>
          <button
            type="button"
            data-resize="both"
            tabIndex={editing ? 0 : -1}
            aria-label={`Size of ${title}, ${cols} of ${COLUMNS} columns, ${rows} rows. Drag, or use arrow keys.`}
            onPointerDown={onResizeStart('xy', side)}
            onKeyDown={sizeKey}
            className={cn('group/handle absolute bottom-[calc(var(--gap)-0.25rem)] z-20 hidden h-6 w-6 touch-none items-end lg:flex', side === 1 ? '-right-1 cursor-nwse-resize justify-end' : '-left-1 cursor-nesw-resize justify-start')}
          >
            <span className={cn('h-4 w-4 border-accent-1 transition-opacity duration-150 group-focus-visible/handle:opacity-100', visible, side === 1 ? 'rounded-br-[calc(var(--radius)*0.9)] border-r-[3px] border-b-[3px]' : 'rounded-bl-[calc(var(--radius)*0.9)] border-b-[3px] border-l-[3px]')} />
          </button>
        </>
      )}
    </motion.div>
  )
}
