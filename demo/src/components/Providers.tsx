'use client'

import { useEffect } from 'react'
import Backdrop from '@/glass/components/background/Backdrop'
// Opt-in: the mesh shader background needs @paper-design/shaders-react.
import '@/glass/components/background/mesh'
import Refraction from '@/glass/components/theme/Refraction'
import ThemeProvider, { useTheme } from '@/glass/components/theme/ThemeProvider'
import { applyTemplate, setBackground } from '@/glass/theme/background'
import { templateVariant } from '@/glass/theme/templates'
import { registerDemoExtras } from './demo-registry'

registerDemoExtras()

// ?theme=prism-light&bg=glyph&motion=off sets the theme on load (used by the screenshot script and for sharing).
function ThemeFromUrl() {
  const { setTheme } = useTheme()
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const t = q.get('theme')
    const bg = q.get('bg')
    const motion = q.get('motion')
    if (!t && !bg && !motion) return
    setTheme((prev) => {
      let next = prev
      const m = t?.match(/^([a-z0-9-]+)-(light|dark)$/)
      const variant = m ? templateVariant(m[1], m[2] as 'light' | 'dark') : null
      if (variant) next = applyTemplate(next, variant)
      if (bg) next = setBackground(next, bg)
      if (motion === 'off' || motion === 'calm' || motion === 'springy') next = { ...next, motion: { ...next.motion, preset: motion } }
      return next
    })
  }, [setTheme])
  return null
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      // Where a real project would also save to its API. The demo keeps prefs in localStorage only.
      persist={undefined}
    >
      <ThemeFromUrl />
      <Refraction />
      <Backdrop />
      <div className="relative z-10 min-h-dvh">{children}</div>
    </ThemeProvider>
  )
}
