'use client'

import * as Menu from '@radix-ui/react-dropdown-menu'
import Spotlight from '../components/motion/Spotlight'
import { Check, MoreHorizontal } from '../components/icons'
import { cn } from '../lib/cn'
import { useWidgetRegistry } from './context'
import { SIZES, useTile } from './FreeGrid'
import type { WidgetInstance } from './layout'
import { COLUMNS } from './pack'

const item = 'flex h-9 cursor-pointer items-center gap-2 rounded-[calc(var(--radius)*0.4)] px-2 text-[13px] outline-none data-[highlighted]:bg-surface-2'
const chip = 'num flex h-9 flex-1 cursor-pointer items-center justify-center rounded-md text-xs outline-none data-[highlighted]:bg-surface-2'

// Every tile's "..." menu: switch style, pick a size, move, remove. Keyboard reachable (Radix menu).
export function WidgetMenu({ instance, onChange, onRemove, onMove }: { instance: WidgetInstance; onChange: (next: WidgetInstance) => void; onRemove?: () => void; onMove?: (delta: -1 | 1) => void }) {
  const def = useWidgetRegistry().get(instance.type)
  const tile = useTile()
  if (!def) return null
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={`${def.title} options`} className="press -mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground md:h-9 md:w-9">
        <MoreHorizontal className="h-4 w-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className="glass-sheet z-50 min-w-52 rounded-[calc(var(--radius)*0.6)] border border-border p-1 text-foreground shadow-lg">
          {def.variants.length > 1 && (
            <>
              <Menu.Label className="px-2 pt-1 pb-0.5 text-[11px] font-semibold tracking-wide text-muted uppercase">Style</Menu.Label>
              <Menu.RadioGroup value={instance.variant} onValueChange={(variant) => onChange({ ...instance, variant })}>
                {def.variants.map((v) => (
                  <Menu.RadioItem key={v.id} value={v.id} className={item}>
                    <span className="w-4">{instance.variant === v.id && <Check className="h-3.5 w-3.5 text-accent-1" />}</span>
                    {v.label}
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
              <Menu.Separator className="my-1 h-px bg-border" />
            </>
          )}
          {tile && (
            <div className="hidden lg:block">
              <Menu.Label className="px-2 pt-1 pb-0.5 text-[11px] font-semibold tracking-wide text-muted uppercase">Size</Menu.Label>
              {/* The menu stays open, so sizes can be tried one after another. */}
              <div className="flex gap-1 px-1 pb-1">
                {SIZES.map((s) => (
                  <Menu.Item key={s.id} onSelect={(e) => { e.preventDefault(); tile.resize({ cols: s.cols, rows: s.rows }) }} className={cn(chip, 'px-2.5', tile.cols === s.cols && tile.rows === s.rows && 'bg-[rgba(var(--accent-1-rgb),0.18)] text-accent-1')}>
                    {s.label}
                  </Menu.Item>
                ))}
              </div>
              <Menu.Item onSelect={(e) => { e.preventDefault(); tile.resize({ cols: COLUMNS }) }} className={item}>Fill the row</Menu.Item>
              <Menu.Item onSelect={(e) => { e.preventDefault(); tile.fit() }} className={item}>Fit to content</Menu.Item>
            </div>
          )}
          {onMove && (
            <>
              <Menu.Separator className="my-1 hidden h-px bg-border lg:block" />
              <Menu.Item onSelect={() => onMove(-1)} className={item}>Move earlier</Menu.Item>
              <Menu.Item onSelect={() => onMove(1)} className={item}>Move later</Menu.Item>
            </>
          )}
          {onRemove && (
            <>
              <Menu.Separator className="my-1 h-px bg-border" />
              <Menu.Item onSelect={onRemove} className={cn(item, 'text-negative')}>Remove</Menu.Item>
            </>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

// The panel every widget renders into: header (title, action, "..." menu), then the body.
// One glass layer: anything inside uses bg-surface-2, never another .glass.
export default function WidgetCard({
  title,
  href,
  action,
  menu,
  className,
  bodyClassName,
  children,
  bare,
}: {
  title?: React.ReactNode
  href?: string
  action?: React.ReactNode
  menu?: React.ReactNode
  className?: string
  bodyClassName?: string
  children: React.ReactNode
  // Hero cards draw their own surface (a gradient) behind the content.
  bare?: boolean
}) {
  return (
    <Spotlight className={cn('flex h-full flex-col', bare && 'border-0', className)}>
      {(title || menu || action) && (
        <header className="flex min-h-11 shrink-0 items-center gap-2 px-[var(--pad)] pt-2">
          {title && (href ? <a href={href} className="truncate text-[13px] font-semibold hover:text-accent-1">{title}</a> : <h2 className="truncate text-[13px] font-semibold">{title}</h2>)}
          <div className="ml-auto flex items-center gap-1">{action}{menu}</div>
        </header>
      )}
      {/* A tile made smaller than its content scrolls instead of cutting it off. */}
      <div className={cn('min-h-0 flex-1 px-[var(--pad)] pb-[var(--pad)] md:overflow-x-clip md:overflow-y-auto md:[scrollbar-width:thin]', !(title || menu || action) && 'pt-[var(--pad)]', bodyClassName)}>{children}</div>
    </Spotlight>
  )
}

// What a widget shows with no data: one muted line and an optional action.
export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-24 flex-col items-center justify-center gap-2 text-center">
      <p className="text-[13px] text-muted">{children}</p>
      {action}
    </div>
  )
}

// The default loading shape: a label and three lines. Widgets can ship their own.
export function WidgetSkeleton() {
  return (
    <div className="glass flex h-full flex-col gap-3 p-[var(--pad)]" aria-hidden>
      <span className="skeleton h-3 w-24 rounded" />
      <span className="skeleton h-4 w-3/4 rounded" />
      <span className="skeleton h-4 w-2/3 rounded" />
      <span className="skeleton h-4 w-1/2 rounded" />
    </div>
  )
}
