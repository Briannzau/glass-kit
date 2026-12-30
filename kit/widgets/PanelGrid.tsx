'use client'

// A page of panels people can arrange: every panel as tall as its content until someone sizes it,
// dragged by its title bar, sized by its edges, with nothing left empty between them. What they
// change is kept per page.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTheme } from '../components/theme/ThemeProvider'
import { Undo } from '../components/icons'
import FreeGrid, { type FreeTile } from './FreeGrid'
import { arrangePanels, type PanelSize } from './panels'

export interface GridPanel {
  id: string
  title: string
  cols: number
  // Leave out to fit the content. A number is a fixed height, for charts and maps.
  rows?: number
  content: React.ReactNode
}

export default function PanelGrid({ panels, storageKey, initial, onChange, className }: {
  panels: GridPanel[]
  // Keeps the arrangement in the browser under this name.
  storageKey?: string
  // An arrangement from your server; wins over the browser's.
  initial?: PanelSize[] | null
  // Gets the new arrangement, or null when it is reset.
  onChange?: (next: PanelSize[] | null) => void
  className?: string
}) {
  const { storage } = useTheme()
  const [saved, setSaved] = useState<PanelSize[] | null>(initial ?? null)
  const [past, setPast] = useState<Array<PanelSize[] | null>>([])
  const [announce, setAnnounce] = useState('')
  const timer = useRef(0)

  // The browser's copy loads after mount, never during server render.
  useEffect(() => {
    const cached = initial === undefined && storageKey ? storage?.read(storageKey) : null
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Array.isArray(cached)) setSaved(cached as PanelSize[])
    return () => window.clearTimeout(timer.current)
    // Mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const save = useCallback(
    (next: PanelSize[] | null) => {
      setSaved(next)
      if (storageKey) storage?.write(storageKey, next)
      onChange?.(next)
    },
    [storage, storageKey, onChange]
  )
  const change = (next: PanelSize[] | null) => {
    setPast((p) => [...p.slice(-19), saved])
    save(next)
    // Undo stays in reach for a while, then gets out of the way.
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPast([]), 12000)
  }
  const undo = () => {
    save(past.at(-1) ?? null)
    setPast(past.slice(0, -1))
  }

  const tiles = useMemo<FreeTile[]>(() => arrangePanels(panels, saved), [panels, saved])
  const content = new Map(panels.map((p) => [p.id, p.content]))
  return (
    <>
      <FreeGrid
        tiles={tiles}
        className={className}
        onAnnounce={setAnnounce}
        onReset={saved ? () => change(null) : undefined}
        onChange={(next) => change(next.map(({ id, cols, rows, fit }) => (fit ? { id, cols } : { id, cols, rows })))}
      >
        {(tile) => content.get(tile.id)}
      </FreeGrid>
      <p aria-live="polite" className="sr-only">{announce}</p>
      {past.length > 0 && (
        <div className="glass-sheet fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border p-1 pl-4 text-[13px] shadow-lg">
          <span className="text-muted">Layout saved</span>
          <button type="button" onClick={undo} className="press flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 font-medium hover:bg-surface-2"><Undo className="h-3.5 w-3.5" />Undo</button>
        </div>
      )}
    </>
  )
}
