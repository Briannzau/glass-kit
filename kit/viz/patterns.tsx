'use client'

// Page patterns: the same skeleton on every tool page, so every app looks like one product.
//   PageHeader → KpiStrip (3–5 numbers) → the one chart that answers the page's question → detail panels.
// Each pattern is one glass layer; anything inside is flat (bg-surface-2). Rules: DASHBOARDS.md.
import { cn } from '../lib/cn'
import { Stat, type StatProps } from './charts'
import type { Tone } from './scale'

export function PageHeader({ title, subtitle, actions, className, as: Title = 'h1' }: { title: string; subtitle?: string; actions?: React.ReactNode; className?: string; as?: 'h1' | 'h2' }) {
  return (
    <div className={cn('glass mb-[var(--gap)] flex flex-wrap items-center justify-between gap-3 px-[var(--pad)] py-3', className)}>
      <div className="min-w-0">
        <Title className="truncate text-xl font-semibold tracking-tight">{title}</Title>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

// 3 to 5 headline numbers in ONE panel, divided by hairlines, instead of a row of separate cards.
export function KpiStrip({ items, className }: { items: Array<StatProps & { key?: string }>; className?: string }) {
  const n = Math.min(items.length, 5)
  const cols = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' }[n] ?? 'lg:grid-cols-4'
  return (
    <section aria-label="Key numbers" className={cn('glass grid grid-cols-2 gap-px overflow-hidden', cols, className)}>
      {items.slice(0, 5).map((it, i) => (
        <div key={it.key ?? it.label} className={cn('min-w-0 p-[var(--pad)]', i > 0 && 'lg:border-l lg:border-border', i % 2 === 1 && 'max-lg:border-l max-lg:border-border', i >= 2 && 'max-lg:border-t max-lg:border-border')}>
          <Stat {...it} size="md" />
        </div>
      ))}
    </section>
  )
}

const SPAN = { 3: 'lg:col-span-3', 4: 'lg:col-span-4', 5: 'lg:col-span-5', 6: 'lg:col-span-6', 7: 'lg:col-span-7', 8: 'lg:col-span-8', 12: 'lg:col-span-12' } as const
export type Span = keyof typeof SPAN

// A 12-column grid for fixed (non-editable) pages. Phones: one column. Tablets: two.
export function DashGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-1 gap-[var(--gap)] md:grid-cols-2 lg:grid-cols-12', className)}>{children}</div>
}

// A titled glass panel. `span` sets its width in a DashGrid; `seeAll` adds the footer link.
export function Panel({ title, action, href, seeAll, span = 6, className, bodyClassName, children }: { title?: string; action?: React.ReactNode; href?: string; seeAll?: { href: string; label?: string }; span?: Span; className?: string; bodyClassName?: string; children: React.ReactNode }) {
  return (
    <section className={cn('glass flex h-full min-w-0 flex-col', span === 12 ? 'md:col-span-2' : span >= 7 && 'md:col-span-2', SPAN[span], className)}>
      {(title || action) && (
        <header className="flex min-h-11 items-center gap-2 px-[var(--pad)] pt-2">
          {title && (href ? <a href={href} className="truncate text-[13px] font-semibold hover:text-accent-1">{title}</a> : <h2 className="truncate text-[13px] font-semibold">{title}</h2>)}
          <div className="ml-auto flex items-center gap-2">{action}</div>
        </header>
      )}
      <div className={cn('min-h-0 flex-1 px-[var(--pad)] pb-[var(--pad)]', !(title || action) && 'pt-[var(--pad)]', bodyClassName)}>{children}</div>
      {seeAll && (
        <a href={seeAll.href} className="border-t border-border px-[var(--pad)] py-2.5 text-xs font-medium text-muted hover:text-foreground">
          {seeAll.label ?? 'See all'}
        </a>
      )}
    </section>
  )
}

export interface ListRow {
  id?: string
  primary: string
  secondary?: string
  // Right side: an amount, a date, a score.
  value?: string
  // A small status dot plus word. Status is never color alone.
  status?: { tone: Tone; label: string }
  href?: string
}

const DOT: Record<Tone, string> = { positive: 'bg-positive', negative: 'bg-negative', warning: 'bg-warning', neutral: 'bg-[var(--text-muted)]' }

// Short lists: 5 to 8 rows, whole row clickable, then "See all". Long tables belong on their own page.
export function RowList({ rows, limit = 6, empty = 'Nothing here yet', className }: { rows: ListRow[]; limit?: number; empty?: string; className?: string }) {
  if (!rows.length) return <p className="py-6 text-center text-[13px] text-muted">{empty}</p>
  return (
    <ul className={cn('-mx-2', className)}>
      {rows.slice(0, limit).map((r, i) => {
        const inner = (
          <>
            {r.status && <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', DOT[r.status.tone])} />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px]">{r.primary}</span>
              {r.secondary && <span className="block truncate text-xs text-muted">{r.secondary}</span>}
            </span>
            {r.status && <span className="sr-only">{r.status.label}</span>}
            {r.value && <span className="num shrink-0 text-[13px] font-medium">{r.value}</span>}
          </>
        )
        return (
          <li key={r.id ?? `${r.primary}-${i}`}>
            {r.href ? (
              <a href={r.href} className="flex min-h-11 items-center gap-3 rounded-[calc(var(--radius)*0.5)] px-2 py-1.5 hover:bg-surface-2">{inner}</a>
            ) : (
              <div className="flex min-h-11 items-center gap-3 px-2 py-1.5">{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
