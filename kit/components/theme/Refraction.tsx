'use client'

import { useEffect, useState } from 'react'
import { useTheme } from './ThemeProvider'

// backdrop-filter: url(#svg) only works in Chromium. Elsewhere (iOS Safari, the PWA) the plain blur stands alone.
const isChromium = () =>
  typeof navigator !== 'undefined' &&
  !!(navigator as Navigator & { userAgentData?: { brands: Array<{ brand: string }> } }).userAgentData?.brands?.some((b) => /Chromium/.test(b.brand))

export function supportsRefraction() {
  return isChromium()
}

export default function Refraction() {
  const { theme } = useTheme()
  const [on, setOn] = useState(false)
  useEffect(() => {
    const enabled = theme.glass.refraction === 'auto' && isChromium()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(enabled)
    document.documentElement.setAttribute('data-refraction', enabled ? 'on' : 'off')
  }, [theme.glass.refraction])
  if (!on) return null
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="glass-refract" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}
