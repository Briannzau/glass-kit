import { cn } from '../../lib/cn'

export default function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('shimmer rounded bg-surface-2', className)} />
}
