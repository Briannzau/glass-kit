'use client'

// Edit layout > Add tile: search, categories, and a live preview of each tile's default style.
import { useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Plus, Search, X } from '../components/icons'
import { cn } from '../lib/cn'
import type { WidgetDefinition, WidgetRegistry } from './registry'
import { WidgetView } from './WidgetView'

function Preview({ def, registry }: { def: WidgetDefinition; registry: WidgetRegistry }) {
  const instance = { id: `preview-${def.id}`, ...registry.create(def.id) }
  return <WidgetView def={def} instance={instance} menu={null} onChange={() => {}} />
}

export default function AddTileSheet({ registry, types, onAdd }: { registry: WidgetRegistry; types: WidgetDefinition[]; onAdd: (type: string) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const categories = useMemo(() => [...new Set(types.map((t) => t.category ?? 'Other'))], [types])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return types.filter((t) => (category === 'All' || (t.category ?? 'Other') === category) && (!q || t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)))
  }, [types, query, category])

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="btn-quiet press min-h-11 md:min-h-0"><Plus className="h-3.5 w-3.5" />Add tile</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="glass-sheet fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col gap-3 overflow-hidden border-l border-border p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)] text-foreground shadow-xl">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-base font-semibold">Add tile</Dialog.Title>
            <Dialog.Close aria-label="Close" className="press flex h-11 w-11 items-center justify-center rounded-md hover:bg-surface-2"><X className="h-4 w-4" /></Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Search and pick a tile to add to the dashboard.</Dialog.Description>
          <label className="relative block">
            <span className="sr-only">Search tiles</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tiles" className="input pl-9" />
          </label>
          {categories.length > 1 && (
            <div role="group" aria-label="Tile categories" className="flex gap-1 overflow-x-auto pb-1">
              {['All', ...categories].map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn('press min-h-11 shrink-0 rounded-full px-3 text-[13px]', category === c ? 'bg-[rgba(var(--accent-1-rgb),0.18)] text-accent-1' : 'text-muted hover:bg-surface-2')}>
                  {c}
                </button>
              ))}
            </div>
          )}
          <ul className="-mx-1 grid flex-1 gap-3 overflow-y-auto px-1 pb-4 sm:grid-cols-2">
            {shown.map((def) => (
              <li key={def.id} className="flex flex-col gap-2 rounded-[calc(var(--radius)*0.6)] border border-border p-2">
                <div className="pointer-events-none h-40 overflow-hidden rounded-[calc(var(--radius)*0.5)]" aria-hidden inert>
                  <div className="h-[200%] w-[200%] origin-top-left scale-50"><Preview def={def} registry={registry} /></div>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium">{def.title}</p>
                    {def.description && <p className="text-[11px] text-muted">{def.description}</p>}
                  </div>
                  <button type="button" onClick={() => { onAdd(def.id); setOpen(false) }} className="btn press min-h-11 shrink-0 md:min-h-0" aria-label={`Add ${def.title}`}><Plus className="h-3.5 w-3.5" />Add</button>
                </div>
              </li>
            ))}
            {shown.length === 0 && <li className="text-[13px] text-muted">No tiles match.</li>}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
