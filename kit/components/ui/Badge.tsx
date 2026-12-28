import { cn } from '../../lib/cn'

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple'
type BadgeSize = 'sm' | 'md'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  children: React.ReactNode
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'text-muted border-border',
  success: 'text-positive border-positive/40',
  warning: 'text-warning border-warning/40',
  danger: 'text-negative border-negative/40',
  info: 'text-accent-1 border-accent-1/40',
  purple: 'text-accent-1 border-accent-1/40',
}

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'text-[11px] px-1.5 h-[18px]',
  md: 'text-xs px-1.5 h-5',
}

export default function Badge({ variant = 'default', size = 'sm', children, className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border font-medium whitespace-nowrap',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
