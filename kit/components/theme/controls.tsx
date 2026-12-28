'use client'

// Small, accessible form controls for the Studio and onboarding.
import { useId } from 'react'
import { motion } from 'motion/react'
import { cn } from '../../lib/cn'

export function Row({ label, hint, children, className }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-h-11 items-center justify-between gap-3', className)}>
      <span className="min-w-0">
        <span className="block text-[13px]">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2">{children}</span>
    </div>
  )
}

export function Slider({ label, value, min, max, step = 1, format = (v) => String(v), onChange }: { label: string; value: number; min: number; max: number; step?: number; format?: (v: number) => string; onChange: (v: number) => void }) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[13px]">{label}</label>
        <span className="num text-xs text-muted">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-range mt-1 h-11 w-full cursor-pointer"
        style={{ '--pct': `${pct}%` } as React.CSSProperties}
      />
    </div>
  )
}

// A row of choices with one sliding highlight. The highlight glides to the pick (instantly when motion is off).
export function Segmented<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: Array<{ value: T; label: React.ReactNode }>; onChange: (v: T) => void; className?: string }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex rounded-full border border-border bg-[rgba(var(--bg-rgb),0.35)] p-1', className)}>
      {options.map((o) => {
        const on = value === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn('press relative flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors', on ? 'text-foreground' : 'text-muted hover:text-foreground')}
          >
            {on && <motion.span layoutId={`seg-${id}`} aria-hidden className="glass-raised absolute inset-0 rounded-full border border-[rgba(var(--accent-1-rgb),0.35)]" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span className="relative flex min-w-0 items-center gap-1.5">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export function Section({ title, description, children, action }: { title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <header className="flex items-end justify-between gap-2">
        <span>
          <h3 className="text-sm font-semibold">{title}</h3>
          {description && <p className="text-xs text-muted">{description}</p>}
        </span>
        {action}
      </header>
      {children}
    </section>
  )
}
