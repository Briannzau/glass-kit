'use client'

import { createElement, useEffect, useState } from 'react'
import { isScene, levelOpacity } from '../../theme/background'
import { useTheme } from '../theme/ThemeProvider'
import { StaticGlows } from './builtins'
import { getBackground } from './registry'

function usePageHidden() {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const onChange = () => setHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return hidden
}

// The page ground: whichever registered background the theme names. Render it once, behind the app.
// `fixed` (default) pins it to the viewport; pass fixed={false} to fill a positioned parent (previews).
export default function Backdrop({ fixed = true, className = '' }: { fixed?: boolean; className?: string }) {
  const { theme, reducedMotion } = useTheme()
  const hidden = usePageHidden()
  const motionOff = theme.motion.preset === 'off' || (reducedMotion && !theme.motion.overrideReducedMotion)
  const Component = getBackground(theme.motion.background) ?? StaticGlows
  const opacity = levelOpacity(theme)
  // Plain and Off are the page color itself; everything else is painted on the ground.
  const painted = opacity > 0 && theme.motion.background !== 'plain'
  return (
    <div aria-hidden data-background={theme.motion.background} className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 z-0 overflow-hidden ${painted ? 'bg-[var(--ground)]' : 'bg-background'} ${className}`}>
      {/* Registry components are module-level and stable, so creating the element by id is safe. */}
      {opacity > 0 && (
        <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: opacity }}>
          {createElement(Component, { theme, still: motionOff || hidden, follow: theme.motion.cursorFollow && !motionOff })}
        </div>
      )}
      {/* Quiet backgrounds get a light wash in the middle, where the numbers are. Scenes run edge to
          edge untouched: every piece of text sits on glass, titles included. */}
      {painted && !isScene(theme.motion.background) && <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_55%_45%,rgba(var(--ground-rgb),0.25),transparent_75%)]" />}
    </div>
  )
}
