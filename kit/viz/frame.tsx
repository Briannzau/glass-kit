'use client'

// The pieces every viz chart is built from: a measured box (charts draw in real pixels, so text
// stays crisp and bars keep their 24px cap), a hover tooltip, a legend, and a hidden table twin.
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'

export function useSize<T extends HTMLElement>(): [React.RefObject<T | null>, { width: number; height: number }] {
  const ref = useRef<T | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      setSize((s) => (Math.abs(s.width - r.width) < 0.5 && Math.abs(s.height - r.height) < 0.5 ? s : { width: r.width, height: r.height }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size]
}

export interface TipRow {
  label: string
  value: string
  color?: string
}

// Floats above the chart at (x, y) inside its relative parent; flips left near the right edge.
export function ChartTip({ x, y, width, title, rows }: { x: number; y: number; width: number; title?: string; rows: TipRow[] }) {
  const flip = x > width * 0.6
  return (
    <div
      role="presentation"
      className="glass-sheet pointer-events-none absolute z-20 min-w-32 rounded-[calc(var(--radius)*0.5)] border border-border px-2.5 py-2 text-xs shadow-lg"
      style={{ left: x, top: y, transform: `translate(${flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}
    >
      {title && <p className="mb-1 font-medium text-muted">{title}</p>}
      <ul className="space-y-0.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2">
            {r.color && <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />}
            <span className="min-w-0 flex-1 truncate">{r.label}</span>
            <span className="num pl-3 font-medium">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Two or more series always get a legend: identity is never color alone.
export function Legend({ items, className }: { items: Array<{ label: string; color: string; value?: string }>; className?: string }) {
  if (items.length < 2) return null
  return (
    <ul className={cn('flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted', className)}>
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: it.color }} />
          <span>{it.label}</span>
          {it.value && <span className="num text-foreground">{it.value}</span>}
        </li>
      ))}
    </ul>
  )
}

// The table twin of a chart: every value reachable without the tooltip. Visually hidden by default.
export function SrTable({ caption, columns, rows, visible = false }: { caption: string; columns: string[]; rows: Array<Array<string | number>>; visible?: boolean }) {
  return (
    <table className={cn(visible ? 'w-full text-[13px]' : 'sr-only')}>
      <caption className={visible ? 'sr-only' : undefined}>{caption}</caption>
      <thead>
        <tr>{columns.map((c) => <th key={c} scope="col" className="py-1 text-left font-medium text-muted">{c}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-border">
            {r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="py-1 text-left font-normal">{c}</th> : <td key={j} className="num py-1 text-right">{c}</td>))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
