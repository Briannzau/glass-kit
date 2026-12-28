'use client'

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useMotionOff, useTheme } from '../components/theme/ThemeProvider'
import { cn } from '../lib/cn'
import Monogram, { type MonogramProps } from './Monogram'

// The kit's mark: glass letters in the theme's accents. `letters` takes your own pair (see Monogram),
// or pass `src` to use an image you already have. `animated` sends one ring out on mount, on every
// change of `pulseKey`, and on a `glass:pulse` window event.
export function Mark({ size = 28, animated = false, pulseKey, label = 'Logo', letters, src, className }: { size?: number; animated?: boolean; pulseKey?: string | number; label?: string; letters?: MonogramProps['letters']; src?: string; className?: string }) {
  const off = useMotionOff()
  const [pulses, setPulses] = useState(0)
  useEffect(() => {
    if (!animated) return
    const bump = () => setPulses((n) => n + 1)
    window.addEventListener('glass:pulse', bump)
    return () => window.removeEventListener('glass:pulse', bump)
  }, [animated])
  const { theme } = useTheme()
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt={label} width={size} height={size} className={cn('shrink-0', className)} />
  return (
    // Noir draws the mark flat in its one accent.
    <Monogram size={size} letters={letters} label={label} flat={theme.templateId === 'noir'} className={cn('shrink-0', className)}>
      {animated && !off && (
        <motion.circle key={`${pulseKey ?? 'mount'}-${pulses}`} cx="18" cy="32" stroke="var(--accent-1)" strokeWidth="2" initial={{ r: 18, opacity: 0.8 }} animate={{ r: 38, opacity: 0 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
      )}
    </Monogram>
  )
}

// Mark + name. The name is yours: <Logo name="Acme" />. Noir prints it lowercase.
export default function Logo({ name, variant = 'full', animated = false, size = 28, pulseKey, letters, src, className }: { name: string; letters?: MonogramProps['letters']; src?: string; variant?: 'mark' | 'wordmark' | 'full'; animated?: boolean; size?: number; pulseKey?: string | number; className?: string }) {
  const { theme } = useTheme()
  const word = (
    <span className="font-bold tracking-[-0.02em]" style={{ fontFamily: 'var(--font-space-grotesk, var(--font-body))', fontSize: size * 0.68 }}>
      {theme.templateId === 'noir' ? name.toLowerCase() : name}
    </span>
  )
  if (variant === 'mark') return <Mark size={size} animated={animated} pulseKey={pulseKey} label={name} letters={letters} src={src} className={className} />
  if (variant === 'wordmark') return <span className={className}>{word}</span>
  return (
    <span className={cn('inline-flex items-center gap-2', className)} aria-label={name}>
      <Mark size={size} animated={animated} pulseKey={pulseKey} label="" letters={letters} src={src} />
      <span aria-hidden>{word}</span>
    </span>
  )
}
