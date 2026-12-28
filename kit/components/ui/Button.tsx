import { forwardRef } from 'react'
import { cn } from '../../lib/cn'
import Spinner from './Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  iconLeft?: React.ReactNode
  iconRight?: React.ReactNode
  children: React.ReactNode
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-[image:var(--gradient-primary)] text-white hover:opacity-90',
  secondary: 'border border-border text-foreground hover:bg-surface-2',
  ghost: 'bg-transparent text-muted hover:text-foreground hover:bg-surface-2',
  danger: 'border border-negative/40 text-negative hover:bg-surface-2',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'text-xs h-7 px-2 rounded-md gap-1.5',
  md: 'text-[13px] h-9 px-3 rounded-md gap-2',
  lg: 'text-[13px] h-11 px-4 rounded-md gap-2',
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      iconLeft,
      iconRight,
      children,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(
          'press inline-flex items-center justify-center font-medium cursor-pointer max-md:min-h-11',
                    'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <Spinner size={size === 'lg' ? 'md' : 'sm'} />
        ) : iconLeft ? (
          <span className="shrink-0">{iconLeft}</span>
        ) : null}
        {children}
        {iconRight && !loading && <span className="shrink-0">{iconRight}</span>}
      </button>
    )
  }
)

Button.displayName = 'Button'

export default Button
