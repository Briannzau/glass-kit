'use client'

import { useRef } from 'react'
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react'
import { useTheme } from '../theme/ThemeProvider'
import { cn } from '../../lib/cn'

// A glass card with the theme's hover lift and, when cursor follow is on, a soft accent
// highlight that springs after the pointer. Renders a plain div's semantics.
export default function Spotlight({ className, children, as: Tag = 'section', ...props }: React.HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' | 'article' }) {
  const { theme, reducedMotion } = useTheme()
  const follow = theme.motion.cursorFollow && theme.motion.preset !== 'off' && !(reducedMotion && !theme.motion.overrideReducedMotion)
  const ref = useRef<HTMLElement>(null)
  const x = useSpring(useMotionValue(-200), { stiffness: 260, damping: 28 })
  const y = useSpring(useMotionValue(-200), { stiffness: 260, damping: 28 })
  const background = useMotionTemplate`radial-gradient(240px circle at ${x}px ${y}px, rgba(var(--accent-1-rgb), 0.14), transparent 70%)`

  return (
    <Tag
      ref={ref as React.Ref<HTMLElement & HTMLDivElement>}
      onPointerMove={follow ? (e: React.PointerEvent<HTMLElement>) => {
        const box = ref.current?.getBoundingClientRect()
        if (!box) return
        x.set(e.clientX - box.left)
        y.set(e.clientY - box.top)
      } : undefined}
      onPointerLeave={follow ? () => { x.set(-200); y.set(-200) } : undefined}
      className={cn('glass lift relative isolate min-w-0 overflow-hidden', className)}
      {...props}
    >
      {follow && <motion.div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background }} />}
      {children}
    </Tag>
  )
}
