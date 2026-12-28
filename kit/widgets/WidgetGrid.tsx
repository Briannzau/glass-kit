'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, type MotionValue } from 'motion/react'
import { useTheme } from '../components/theme/ThemeProvider'
import { Check, GripVertical, LayoutGrid, RotateCcw } from '../components/icons'
import { cn } from '../lib/cn'
import { WIDGETS_STORAGE_KEY } from '../theme/css'
import AddTileSheet from './AddTileSheet'
import { useWidgetRegistry, WidgetRegistryProvider } from './context'
import { addWidget, COLS, moveWidget, normalizeWidgetPrefs, removeWidget, snapCols, updateWidget, type Audience, type Cols, type Rows, type WidgetInstance, type WidgetPrefs } from './layout'
import type { WidgetRegistry } from './registry'
import { WidgetMenu } from './WidgetCard'
import { WidgetView } from './WidgetView'

// 12 columns from lg, 6 on tablets, 2 on phones. Literal class names so Tailwind sees them.
const SPAN: Record<Cols, string> = { 3: 'lg:col-span-3', 4: 'lg:col-span-4', 5: 'lg:col-span-5', 6: 'lg:col-span-6', 8: 'lg:col-span-8', 12: 'lg:col-span-12' }
const MD_SPAN: Record<Cols, string> = { 3: 'md:col-span-3', 4: 'md:col-span-3', 5: 'md:col-span-6', 6: 'md:col-span-6', 8: 'md:col-span-6', 12: 'md:col-span-6' }
const ROW: Record<Rows, string> = { 1: 'lg:row-span-1', 2: 'lg:row-span-2', 3: 'lg:row-span-3' }
// Phones stack tiles; small one-row tiles pair up two across. Height floors keep charts usable.
const MOBILE_MIN: Record<Rows, string> = { 1: 'min-h-32', 2: 'min-h-72', 3: 'min-h-96' }

interface TileProps {
  instance: WidgetInstance
  index: number
  count: number
  editing: boolean
  dragging: boolean
  onChange: (next: WidgetInstance) => void
  onRemove: () => void
  onMove: (to: number) => void
  onDragStart: (e: React.PointerEvent) => void
  gridRef: React.RefObject<HTMLDivElement | null>
  // While this tile is dragged, it rides these offsets under the finger.
  drag?: { x: MotionValue<number>; y: MotionValue<number> }
  // Layout animation: false when motion is off.
  animateLayout: boolean
  data?: unknown
}

function Tile({ instance, index, count, editing, dragging, onChange, onRemove, onMove, onDragStart, gridRef, drag, animateLayout, data }: TileProps) {
  const def = useWidgetRegistry().get(instance.type)
  if (!def) return null
  const menu = <WidgetMenu instance={instance} onChange={onChange} onRemove={editing ? onRemove : undefined} onMove={editing ? (d) => onMove(index + d) : undefined} />

  // Drag the right edge to resize; widths snap to the allowed spans. Arrow keys step through them.
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault()
    const grid = gridRef.current
    if (!grid) return
    const colWidth = grid.getBoundingClientRect().width / 12
    const startX = e.clientX
    const startCols = instance.cols
    let last = instance.cols
    const onMoveResize = (ev: PointerEvent) => {
      const snapped = snapCols(startCols + Math.round((ev.clientX - startX) / colWidth))
      if (snapped !== last) {
        last = snapped
        onChange({ ...instance, cols: snapped })
      }
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMoveResize)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMoveResize)
    window.addEventListener('pointerup', onUp)
  }
  const resizeKey = (e: React.KeyboardEvent) => {
    const i = COLS.indexOf(instance.cols)
    const next = e.key === 'ArrowRight' ? COLS[Math.min(COLS.length - 1, i + 1)] : e.key === 'ArrowLeft' ? COLS[Math.max(0, i - 1)] : null
    if (!next) return
    e.preventDefault()
    onChange({ ...instance, cols: next })
  }
  const moveKey = (e: React.KeyboardEvent) => {
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0
    if (!delta) return
    e.preventDefault()
    onMove(index + delta)
  }

  return (
    <motion.div
      data-tile-id={instance.id}
      // The other tiles glide to their new places; the dragged one follows the pointer instead.
      layout={animateLayout && !dragging ? 'position' : false}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      style={dragging && drag ? { x: drag.x, y: drag.y, zIndex: 30 } : undefined}
      animate={{ scale: dragging ? 1.03 : 1 }}
      className={cn(
        'relative min-w-0',
        instance.cols <= 4 && instance.rows === 1 ? 'col-span-1' : 'col-span-2',
        MD_SPAN[instance.cols],
        SPAN[instance.cols],
        ROW[instance.rows],
        MOBILE_MIN[instance.rows],
        'lg:min-h-0',
        dragging && 'pointer-events-none [&>*]:shadow-2xl',
        editing && !dragging && 'animate-[glass-wiggle_0.35s_ease-in-out_infinite_alternate]'
      )}
    >
      <WidgetView def={def} instance={instance} menu={menu} onChange={onChange} data={data} />
      {editing && (
        <>
          <button
            type="button"
            onPointerDown={onDragStart}
            onKeyDown={moveKey}
            aria-label={`Move ${def.title}, position ${index + 1} of ${count}. Drag, or use arrow keys.`}
            className="press absolute top-2 left-1/2 z-10 flex h-11 w-14 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full bg-[rgba(var(--accent-1-rgb),0.9)] text-white shadow-lg active:cursor-grabbing md:h-8"
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <span
            role="slider"
            tabIndex={0}
            aria-label={`Width of ${def.title}`}
            aria-valuemin={COLS[0]}
            aria-valuemax={COLS[COLS.length - 1]}
            aria-valuenow={instance.cols}
            aria-valuetext={`${instance.cols} of 12 columns`}
            onPointerDown={startResize}
            onKeyDown={resizeKey}
            className="absolute top-1/2 -right-1 z-10 hidden h-12 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-[rgba(var(--accent-1-rgb),0.9)] shadow lg:block"
          />
        </>
      )}
    </motion.div>
  )
}

export interface WidgetGridProps {
  // The layout to show when nothing is saved (and what Reset goes back to).
  defaultLayout: WidgetInstance[]
  // A saved layout from your server; wins over the local cache. Normalized on read.
  initial?: unknown
  registry?: WidgetRegistry
  // 'restricted' shows only widgets marked memberSafe (shared or guest views).
  audience?: Audience
  // Places the Edit layout controls yourself, usually in the page's title panel. Without it they sit
  // in their own small panel above the grid.
  header?: (tools: React.ReactNode) => React.ReactNode
  // Hide the Edit layout button (read-only dashboards, previews).
  editable?: boolean
  // Saves separately per dashboard when a page has more than one grid.
  storageKey?: string
  onChange?: (prefs: WidgetPrefs) => void
  // Per-tile data by tile id, for pages that fetch everything up front.
  data?: Record<string, unknown>
  label?: string
  className?: string
}

export default function WidgetGrid({ defaultLayout, initial, registry: given, audience = 'full', editable = true, header, storageKey = WIDGETS_STORAGE_KEY, onChange, data, label = 'Dashboard', className }: WidgetGridProps) {
  const fromContext = useWidgetRegistry()
  const registry = given ?? fromContext
  const { storage, saveWidgets, theme, reducedMotion } = useTheme()
  const [prefs, setPrefs] = useState<WidgetPrefs>(() => normalizeWidgetPrefs(initial, registry, defaultLayout, audience))
  const [editing, setEditing] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const gridRef = useRef<HTMLDivElement>(null)
  const prefsRef = useRef(prefs)
  const callbacks = useRef({ onChange, saveWidgets })
  useEffect(() => {
    prefsRef.current = prefs
    callbacks.current = { onChange, saveWidgets }
  })

  // The local cache loads after mount (never during server render), unless the server gave a layout.
  useEffect(() => {
    if (initial !== undefined) return
    const cached = storage?.read(storageKey)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (cached) setPrefs(normalizeWidgetPrefs(cached, registry, defaultLayout, audience))
    // Mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = useCallback(
    (next: WidgetPrefs) => {
      prefsRef.current = next
      setPrefs(next)
      storage?.write(storageKey, next)
      callbacks.current.saveWidgets(next)
      callbacks.current.onChange?.(next)
    },
    [storage, storageKey]
  )

  const titleOf = (id: string) => registry.get(prefsRef.current.layout.find((w) => w.id === id)?.type ?? '')?.title ?? 'Tile'
  const move = (id: string, to: number) => {
    const next = moveWidget(prefsRef.current, id, to)
    if (next === prefsRef.current) return
    update(next)
    setAnnounce(`${titleOf(id)} moved to position ${next.layout.findIndex((w) => w.id === id) + 1} of ${next.layout.length}`)
  }

  // Pointer drag, like rearranging a phone home screen: the tile lifts and follows the pointer,
  // and the others slide out of its way as it passes over them. On release it settles into its slot.
  const motionOn = theme.motion.preset !== 'off' && !(reducedMotion && !theme.motion.overrideReducedMotion)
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
      dragX.set(p.x - g.left - p.grabX - el.offsetLeft)
      dragY.set(p.y - g.top - p.grabY - el.offsetTop)
    },
    [dragX, dragY]
  )
  // When the order changes under the pointer, the slot moved: re-aim so the tile stays put.
  useLayoutEffect(() => {
    if (dragId) follow(dragId)
  }, [prefs, dragId, follow])

  const startDrag = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`)
    const r = el?.getBoundingClientRect()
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
      const from = prefsRef.current.layout.findIndex((w) => w.id === id)
      const to = prefsRef.current.layout.findIndex((w) => w.id === over)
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

  const types = registry.list().filter((d) => audience === 'full' || d.memberSafe)

  const tools = editable ? (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {editing && (
        <>
          <AddTileSheet registry={registry} types={types} onAdd={(type) => update(addWidget(prefsRef.current, registry.create(type, prefsRef.current.defaults)))} />
          <button type="button" onClick={() => update({ ...prefsRef.current, layout: normalizeWidgetPrefs(null, registry, defaultLayout, audience).layout })} className="btn-quiet press">
            <RotateCcw className="h-3.5 w-3.5" />Reset
          </button>
        </>
      )}
      <button type="button" onClick={() => setEditing((v) => !v)} aria-pressed={editing} className={editing ? 'btn press' : 'btn-quiet press'}>
        {editing ? <Check className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
        {editing ? 'Done' : 'Edit layout'}
      </button>
    </div>
  ) : null

  return (
    // Tiles and their menus look widgets up through context, so a registry passed as a prop has to go there too.
    <WidgetRegistryProvider registry={registry}>
    <section aria-label={label} className={className}>
      {header ? header(tools) : tools && <div className="glass mb-[var(--gap)] ml-auto w-fit p-1.5">{tools}</div>}
      <p aria-live="polite" className="sr-only">{announce}</p>
      <div ref={gridRef} className="relative grid grid-cols-2 gap-[calc(var(--gap)*0.7)] md:grid-cols-6 md:gap-[var(--gap)] lg:auto-rows-[9.5rem] lg:grid-flow-row-dense lg:grid-cols-12">
        {prefs.layout.map((tile, index) => (
          <Tile
            key={tile.id}
            instance={tile}
            index={index}
            count={prefs.layout.length}
            editing={editing}
            dragging={dragId === tile.id}
            onChange={(next) => update(updateWidget(prefsRef.current, next))}
            onRemove={() => update(removeWidget(prefsRef.current, tile.id))}
            onMove={(to) => move(tile.id, to)}
            onDragStart={startDrag(tile.id)}
            gridRef={gridRef}
            drag={dragId === tile.id ? { x: dragX, y: dragY } : undefined}
            animateLayout={motionOn}
            data={data?.[tile.id]}
          />
        ))}
      </div>
      {prefs.layout.length === 0 && <p className="glass px-[var(--pad)] py-10 text-center text-[13px] text-muted">No tiles. {editable ? 'Edit layout, then Add tile.' : ''}</p>}
    </section>
    </WidgetRegistryProvider>
  )
}
