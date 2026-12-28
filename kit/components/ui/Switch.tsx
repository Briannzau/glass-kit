'use client'

import { motion } from 'motion/react'
import { useState } from 'react'
import { cn } from '../../lib/cn'

// A real switch: button role="switch", spring knob that stretches a little while pressed.
export default function Switch({
  checked,
  onChange,
  label,
  disabled,
  className,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  className?: string
}) {
  const [pressed, setPressed] = useState(false)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={cn(
        // 44px tall hit area around a 24px track.
        'group relative inline-flex h-11 w-12 shrink-0 cursor-pointer items-center disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'justify-end' : 'justify-start',
        className
      )}
    >
      <span className={cn('absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 rounded-full transition-colors duration-200', checked ? 'bg-accent-1' : 'bg-[rgba(var(--text-rgb),0.2)]')} style={checked ? { background: 'var(--gradient-primary)' } : undefined} />
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 600, damping: 32 }}
        animate={{ width: pressed ? 24 : 18 }}
        className="relative mx-[3px] h-[18px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)]"
      />
    </button>
  )
}
