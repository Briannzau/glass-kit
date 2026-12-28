'use client'

// A status feed: what happened, newest first, with a colored state per row.
import { cn } from '../../lib/cn'
import type { WidgetProps } from '../registry'
import WidgetCard, { Empty } from '../WidgetCard'
import { define, type ExampleOptions } from './shared'

export type FeedStatus = 'ok' | 'info' | 'warn' | 'error'

export interface FeedItem {
  id: string
  // Shown as is: "09:41", "2m ago".
  at: string
  title: string
  detail?: string
  status: FeedStatus
}

export interface FeedData {
  items: FeedItem[]
  // One line summarizing the whole feed, in the header.
  summary?: string
}

const DOT: Record<FeedStatus, string> = { ok: 'bg-positive', info: 'bg-accent-1', warn: 'bg-warning', error: 'bg-negative' }
const WORD: Record<FeedStatus, string> = { ok: 'OK', info: 'Info', warn: 'Warning', error: 'Error' }

function FeedWidget({ instance, title, data, menu }: WidgetProps<FeedData>) {
  if (data.items.length === 0) return <WidgetCard title={title} menu={menu}><Empty>All quiet</Empty></WidgetCard>
  const compact = instance.variant === 'compact'
  return (
    <WidgetCard title={title} menu={menu} action={data.summary ? <span className="text-xs text-muted">{data.summary}</span> : null} bodyClassName="overflow-y-auto pt-0">
      <ol className={cn(!compact && 'relative ml-1 border-l border-border')} aria-label={`${title}, newest first`}>
        {data.items.map((it) => (
          <li key={it.id} className={cn('relative flex gap-3', compact ? 'min-h-9 items-center' : 'pb-3 pl-4')}>
            <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', DOT[it.status], !compact && 'absolute top-1.5 -left-[5px] ring-2 ring-[var(--bg)]')} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-[13px]">{it.title}</span>
                <span className="num shrink-0 text-[11px] text-muted">{it.at}</span>
              </span>
              {!compact && it.detail && <span className="block truncate text-[11px] text-muted">{it.detail}</span>}
              <span className="sr-only">Status: {WORD[it.status]}</span>
            </span>
          </li>
        ))}
      </ol>
    </WidgetCard>
  )
}

export const feedWidget = (opts: ExampleOptions<FeedData>) =>
  define(opts, { description: 'Events, newest first, each with a state.', category: 'Lists', defaultSize: { cols: 4, rows: 2 }, variants: [{ id: 'timeline', label: 'Timeline' }, { id: 'compact', label: 'Compact' }] }, FeedWidget)
