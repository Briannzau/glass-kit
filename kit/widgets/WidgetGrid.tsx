'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTheme } from '../components/theme/ThemeProvider'
import { Check, LayoutGrid, RotateCcw, Undo } from '../components/icons'
import { WIDGETS_STORAGE_KEY } from '../theme/css'
import AddTileSheet from './AddTileSheet'
import { useWidgetRegistry, WidgetRegistryProvider } from './context'
import FreeGrid from './FreeGrid'
import { addWidget, moveWidget, normalizeWidgetPrefs, removeWidget, updateWidget, type Audience, type WidgetInstance, type WidgetPrefs } from './layout'
import type { Sized } from './pack'
import type { WidgetRegistry } from './registry'
import { WidgetMenu } from './WidgetCard'
import { WidgetView } from './WidgetView'

const UNDO_STEPS = 20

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
  const { storage, saveWidgets } = useTheme()
  const [prefs, setPrefs] = useState<WidgetPrefs>(() => normalizeWidgetPrefs(initial, registry, defaultLayout, audience))
  const [editing, setEditing] = useState(false)
  const [announce, setAnnounce] = useState('')
  // Every change to the layout can be taken back, newest first.
  const [past, setPast] = useState<WidgetPrefs[]>([])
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

  const save = useCallback(
    (next: WidgetPrefs) => {
      prefsRef.current = next
      setPrefs(next)
      storage?.write(storageKey, next)
      callbacks.current.saveWidgets(next)
      callbacks.current.onChange?.(next)
    },
    [storage, storageKey]
  )
  const update = useCallback(
    (next: WidgetPrefs) => {
      const before = prefsRef.current
      if (next === before) return
      setPast((p) => [...p.slice(1 - UNDO_STEPS), before])
      save(next)
    },
    [save]
  )
  const undo = () => {
    const last = past.at(-1)
    if (!last) return
    setPast(past.slice(0, -1))
    save(last)
    setAnnounce('Undone')
  }

  const tiles = useMemo(() => prefs.layout.map(({ id, type, cols, rows }) => ({ id, cols, rows, title: registry.get(type)?.title ?? 'Tile' })), [prefs.layout, registry])
  const sized = (layout: WidgetInstance[], { id, cols, rows }: Sized) => layout.filter((w) => w.id === id).map((w) => ({ ...w, cols, rows }))
  const changeTiles = (next: Sized[]) => update({ ...prefsRef.current, layout: next.flatMap((t) => sized(prefsRef.current.layout, t)) })

  const types = registry.list().filter((d) => audience === 'full' || d.memberSafe)

  const tools = editable ? (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {past.length > 0 && (
        <button type="button" onClick={undo} className="btn-quiet press min-h-11 md:min-h-0">
          <Undo className="h-3.5 w-3.5" />Undo
        </button>
      )}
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
      <FreeGrid tiles={tiles} onChange={changeTiles} editing={editing} resizable={editable} onAnnounce={setAnnounce}>
        {(at, index) => {
          const [tile] = sized(prefs.layout, at)
          const def = tile && registry.get(tile.type)
          if (!def) return null
          const change = (next: WidgetInstance) => update(updateWidget(prefsRef.current, next))
          const menu = (
            <WidgetMenu
              instance={tile}
              onChange={change}
              onRemove={editing ? () => update(removeWidget(prefsRef.current, tile.id)) : undefined}
              onMove={editing ? (d) => update(moveWidget(prefsRef.current, tile.id, index + d)) : undefined}
            />
          )
          return <WidgetView def={def} instance={tile} menu={menu} onChange={change} data={data?.[tile.id]} />
        }}
      </FreeGrid>
      {prefs.layout.length === 0 && <p className="glass px-[var(--pad)] py-10 text-center text-[13px] text-muted">No tiles. {editable ? 'Edit layout, then Add tile.' : ''}</p>}
    </section>
    </WidgetRegistryProvider>
  )
}
