'use client'

// A ranked or recent list: rows with a title, a meta line and a value.
import { cn } from '../../lib/cn'
import type { WidgetProps } from '../registry'
import WidgetCard, { Empty } from '../WidgetCard'
import { define, formatter, TONE_TEXT, type ExampleOptions, type Tone } from './shared'

export interface ListItem {
  id: string
  title: string
  meta?: string
  value?: number
  // Text instead of a number: "Done", "2h".
  badge?: string
  tone?: Tone
  href?: string
}

export interface ListData {
  items: ListItem[]
  format?: Intl.NumberFormatOptions
  empty?: string
}

function ListWidget({ instance, title, data, menu }: WidgetProps<ListData>) {
  const format = formatter(data.format)
  const def = instance.variant
  if (data.items.length === 0) return <WidgetCard title={title} menu={menu}><Empty>{data.empty ?? 'Nothing here yet'}</Empty></WidgetCard>
  return (
    <WidgetCard title={title} menu={menu} bodyClassName="overflow-y-auto pt-0">
      <ol className={cn(def === 'ranked' ? 'space-y-2' : 'divide-y divide-border')}>
        {data.items.map((it, i) => {
          const Row = it.href ? 'a' : 'div'
          return (
            <li key={it.id}>
              <Row {...(it.href ? { href: it.href } : {})} className={cn('flex min-h-11 items-center gap-3', def === 'ranked' ? 'rounded-[calc(var(--radius)*0.5)] bg-surface-2 px-2.5' : 'py-1', it.href && 'hover:text-accent-1')}>
                {def === 'ranked' && <span className="num w-5 text-xs text-muted">{i + 1}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{it.title}</span>
                  {it.meta && <span className="block truncate text-[11px] text-muted">{it.meta}</span>}
                </span>
                {it.value !== undefined && <span className={cn('num shrink-0 text-[13px]', it.tone && TONE_TEXT[it.tone])}>{format(it.value)}</span>}
                {it.badge && <span className={cn('shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px]', it.tone ? TONE_TEXT[it.tone] : 'text-muted')}>{it.badge}</span>}
              </Row>
            </li>
          )
        })}
      </ol>
    </WidgetCard>
  )
}

export const listWidget = (opts: ExampleOptions<ListData>) =>
  define(opts, { description: 'Rows with a title, a detail and a value.', category: 'Lists', defaultSize: { cols: 4, rows: 2 }, variants: [{ id: 'rows', label: 'Rows' }, { id: 'ranked', label: 'Ranked' }] }, ListWidget)
