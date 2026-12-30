'use client'

// Tiles you size and arrange freely, with no empty space between them. Drag an edge or a corner and
// the neighbors give or take the room; drag a tile and the rest close up around it. WidgetGrid is
// this plus the widget registry; use it directly for any page made of panels.

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { animate, motion, useMotionValue, type MotionValue } from 'motion/react'
import { useTheme } from '../components/theme/ThemeProvider'
import { GripVertical } from '../components/icons'
import { cn } from '../lib/cn'
import { COL_STEP, COLUMNS, drawnSizes, pack, ROW_STEP, roundRows, sizeTile, type Packed, type Placed, type Sized } from './pack'

export interface FreeTile extends Sized {
  title: string
  // As tall as its content, whatever that is today. `rows` is the guess used until it is measured.
  // Turns off when someone sets a height, and back on with Fit to content.
  fit?: boolean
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
  // Adds "Reset this page" to the size menu.
  onReset?: () => void
  // Screen readers hear what changed.
  onAnnounce?: (message: string) => void
}

export default function FreeGrid<T extends FreeTile>({ tiles, onChange, children, editing = false, resizable = true, className, onReset, onAnnounce }: FreeGridProps<T>) {
  const { theme, reducedMotion } = useTheme()
  const motionOn = theme.motion.preset !== 'off' && !(reducedMotion && !theme.motion.overrideReducedMotion)
  const gridRef = useRef<HTMLDivElement>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  // While an edge is dragged: the sizes under the pointer, saved on release.
  const [sizing, setSizing] = useState<{ id: string; tiles: T[] } | null>(null)

  const [measured, setMeasured] = useState<ReadonlyMap<string, number>>(new Map())
  const known = useMemo(() => tiles.map((t) => (t.fit && measured.has(t.id) ? { ...t, rows: measured.get(t.id)! } : t)), [tiles, measured])
  const shown = sizing?.tiles ?? known
  const held = sizing?.id
  const desktop = useMemo(() => pack(shown, { held }), [shown, held])
  const tablet = useMemo(() => pack(shown.map((t) => ({ ...t, cols: shareOfTablet(t.cols) })), { columns: TABLET }), [shown])
  const pairs = useMemo(() => phonePairs(shown), [shown])
  const drawn = useMemo(() => new Map(drawnSizes(shown, desktop).map((t) => [t.id, t])), [shown, desktop])

  const latest = useRef({ tiles: known, onChange, onAnnounce })
  useLayoutEffect(() => {
    latest.current = { tiles: known, onChange, onAnnounce }
  })

  // Tiles that fit their content are measured before the page paints, and again when the content or the page changes.
  const fitIds = tiles.filter((t) => t.fit).map((t) => t.id).join(' ')
  const isSizing = sizing !== null
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid || !fitIds || isSizing) return
    const ids = fitIds.split(' ')
    const measure = () => {
      const next = new Map(ids.flatMap((id) => {
        const rows = contentRows(grid.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`))
        return rows ? [[id, rows] as const] : []
      }))
      setMeasured((now) => (next.size === now.size && [...next].every(([id, rows]) => now.get(id) === rows) ? now : next))
    }
    measure()
    let frame = 0
    const watcher = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    })
    watcher.observe(grid)
    for (const el of grid.querySelectorAll('[data-tile-id] > * > *, [data-tile-id] > * > * > *')) watcher.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
    }
  }, [fitIds, isSizing])

  const tileEl = (id: string) => gridRef.current?.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`) ?? null

  const resize = useCallback((id: string, size: { cols?: number; rows?: number }) => {
    const { tiles, onChange, onAnnounce } = latest.current
    const sized = setHeight(sizeTile(tiles, id, size), id, size.rows)
    const next = drawnSizes(sized, pack(sized, { held: id }))
    const now = next.find((t) => t.id === id)
    onChange(next)
    if (now) onAnnounce?.(`${now.title}: ${now.cols} of ${COLUMNS} columns, ${now.rows} rows`)
  }, [])

  const fit = useCallback(
    (id: string) => {
      const { tiles, onChange } = latest.current
      if (tiles.find((t) => t.id === id)?.fit !== undefined) return onChange(tiles.map((t) => (t.id === id ? { ...t, fit: true } : t)))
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

  // The corner, pressed without dragging, opens the size menu instead.
  const startResize = (id: string, edge: Edge, side: 1 | -1, onPress?: () => void) => (e: React.PointerEvent) => {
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
      next = setHeight(sizeTile(base, id, { cols, rows }), id, rows)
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
      if (save && next === base) onPress?.()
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

  // A panel also moves by its title bar, once the pointer has gone far enough to mean it.
  const grabTitle = (id: string) => (e: React.PointerEvent) => {
    const at = e.target as HTMLElement
    if (e.button !== 0 || e.pointerType !== 'mouse' || !at.closest('header') || at.closest('a, button, input, select, textarea, label, [role]')) return
    const down = e
    const start = startDrag(id)
    const onMove = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY) < 6) return
      done()
      window.getSelection()?.removeAllRanges()
      start(down)
    }
    const done = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', done)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', done)
  }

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
    // Tiles carry the gap below them, so heights can move in fine steps; the last gap is taken back here,
    // inside its own box so whatever follows on the page keeps its spacing.
    <div className="flow-root">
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
            onGrab={resizable ? grabTitle(tile.id) : undefined}
            onResizeStart={(edge, side, onPress) => startResize(tile.id, edge, side, onPress)}
            onReset={onReset}
            onMove={(to) => move(tile.id, to)}
            resize={resize}
            fit={fit}
          >
            {children(drawn.get(tile.id) ?? tile, index)}
          </TileFrame>
        ))}
      </div>
    </div>
  )
}

// A height someone chose replaces fitting the content.
const setHeight = <T extends FreeTile>(tiles: T[], id: string, rows?: number) => (rows === undefined ? tiles : tiles.map((t) => (t.id === id && t.fit ? { ...t, fit: false } : t)))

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

export const menuItem = 'flex h-9 cursor-pointer items-center gap-2 rounded-[calc(var(--radius)*0.4)] px-2 text-[13px] outline-none data-[highlighted]:bg-surface-2'
const sizeChip = 'flex h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-2.5 text-xs outline-none data-[highlighted]:bg-surface-2'

// The size part of a tile's menu. It stays open, so sizes can be tried one after another.
export function SizeItems({ tile }: { tile: TileControls }) {
  const pick = (run: () => void) => (e: Event) => {
    e.preventDefault()
    run()
  }
  return (
    <>
      <Menu.Label className="px-2 pt-1 pb-0.5 text-[11px] font-semibold tracking-wide text-muted uppercase">Size</Menu.Label>
      <div className="flex gap-1 px-1 pb-1">
        {SIZES.map((s) => (
          <Menu.Item key={s.id} onSelect={pick(() => tile.resize({ cols: s.cols, rows: s.rows }))} className={cn(sizeChip, tile.cols === s.cols && tile.rows === s.rows && 'bg-[rgba(var(--accent-1-rgb),0.18)] text-accent-1')}>
            {s.label}
          </Menu.Item>
        ))}
      </div>
      <Menu.Item onSelect={pick(() => tile.resize({ cols: COLUMNS }))} className={menuItem}>Fill the row</Menu.Item>
      <Menu.Item onSelect={pick(tile.fit)} className={menuItem}>Fit to content</Menu.Item>
    </>
  )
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
  onGrab?: (e: React.PointerEvent) => void
  onResizeStart: (edge: Edge, side: 1 | -1, onPress?: () => void) => (e: React.PointerEvent) => void
  onReset?: () => void
  onMove: (to: number) => void
  resize: (id: string, size: { cols?: number; rows?: number }) => void
  fit: (id: string) => void
  children: React.ReactNode
}

function TileFrame({ tile, index, count, at, tabletAt, half, editing, resizable, sizing, dragging, drag, onDragStart, onGrab, onResizeStart, onReset, onMove, resize, fit, children }: TileFrameProps) {
  const { id, title, cols, rows } = tile
  const controls = useMemo<TileControls>(() => ({ cols, rows, resize: (size) => resize(id, size), fit: () => fit(id) }), [cols, rows, id, resize, fit])
  const [menuOpen, setMenuOpen] = useState(false)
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
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setMenuOpen(true)
    }
    if (!step) return
    e.preventDefault()
    resize(id, step)
  }
  const visible = sizing || editing || menuOpen ? 'opacity-100' : 'opacity-0 group-hover/handle:opacity-100'
  const bar = cn('rounded-full bg-accent-1 shadow transition-opacity duration-150', visible)

  return (
    <motion.div
      data-tile-id={id}
      onPointerDown={onGrab}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      style={{
        ...({ '--col': line(at.x, at.w), '--row': line(at.y, at.h), '--col-md': line(tabletAt.x, tabletAt.w), '--row-md': line(tabletAt.y, tabletAt.h) } as React.CSSProperties),
        ...(dragging && drag ? { x: drag.x, y: drag.y, zIndex: 30 } : {}),
      }}
      animate={{ scale: dragging ? 1.02 : 1 }}
      className={cn(
        'relative min-w-0 md:min-h-0 md:[&>:first-child]:h-full md:pb-[var(--gap)] md:[grid-column:var(--col-md)] md:[grid-row:var(--row-md)] lg:[grid-column:var(--col)] lg:[grid-row:var(--row)]',
        half ? 'col-span-1' : 'col-span-2',
        !tile.fit && phoneFloor(rows),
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
            aria-label={`Size of ${title}, ${cols} of ${COLUMNS} columns, ${rows} rows. Drag, use arrow keys, or press for sizes.`}
            onPointerDown={onResizeStart('xy', side, () => setMenuOpen(true))}
            onKeyDown={sizeKey}
            className={cn('group/handle absolute bottom-[calc(var(--gap)-0.25rem)] z-20 hidden h-6 w-6 touch-none items-end lg:flex', side === 1 ? '-right-1 cursor-nwse-resize justify-end' : '-left-1 cursor-nesw-resize justify-start')}
          >
            <span className={cn('h-4 w-4 border-accent-1 transition-opacity duration-150 group-focus-visible/handle:opacity-100', visible, side === 1 ? 'rounded-br-[calc(var(--radius)*0.9)] border-r-[3px] border-b-[3px]' : 'rounded-bl-[calc(var(--radius)*0.9)] border-b-[3px] border-l-[3px]')} />
          </button>
          <Menu.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Menu.Trigger asChild>
              <span aria-hidden className={cn('pointer-events-none absolute bottom-[var(--gap)] h-px w-px', side === 1 ? 'right-0' : 'left-0')} />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content align={side === 1 ? 'end' : 'start'} sideOffset={6} className="glass-sheet z-50 min-w-52 rounded-[calc(var(--radius)*0.6)] border border-border p-1 text-foreground shadow-lg">
                <SizeItems tile={controls} />
                <Menu.Separator className="my-1 h-px bg-border" />
                {index > 0 && <Menu.Item onSelect={() => onMove(index - 1)} className={menuItem}>Move earlier</Menu.Item>}
                {index < count - 1 && <Menu.Item onSelect={() => onMove(index + 1)} className={menuItem}>Move later</Menu.Item>}
                {onReset && <Menu.Item onSelect={onReset} className={menuItem}>Reset this page</Menu.Item>}
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </>
      )}
    </motion.div>
  )
}
