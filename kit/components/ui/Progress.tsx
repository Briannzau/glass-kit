import { cn } from '../../lib/cn'

// A thin bar. `marker` draws a tick at that percent; color is status only.
export default function Progress({
  percent,
  tone = 'neutral',
  marker,
  label,
  className,
}: {
  percent: number
  tone?: 'neutral' | 'good' | 'warning' | 'urgent' | 'info'
  marker?: number
  label: string
  className?: string
}) {
  const fill = { neutral: 'bg-accent-1', good: 'bg-positive', warning: 'bg-warning', urgent: 'bg-negative', info: 'bg-accent-1' }[tone]
  return (
    <div role="img" aria-label={label} className={cn('relative h-1.5 rounded-full bg-track', className)}>
      {/* Fills from 0 on mount, at the theme's speed. */}
      <div className={cn('grow-x h-full origin-left rounded-full', fill)} style={{ width: `${Math.max(0, Math.min(percent, 100))}%`, background: tone === 'neutral' || tone === 'info' ? 'var(--gradient-primary)' : undefined }} />
      {marker !== undefined && <div className="absolute -top-0.5 h-2 w-px bg-foreground" style={{ left: `${marker}%` }} />}
    </div>
  )
}
