'use client'

import NumberFlow, { type Format } from '@number-flow/react'
import { useTheme } from '../theme/ThemeProvider'

// Numbers that matter: only the digits that change roll. Motion-off themes jump straight to the value.
// Pass Intl.NumberFormat options: currency, percent, compact, units (NumberFlow supports all but scientific notation).
export default function Num({
  value,
  format = { maximumFractionDigits: 0 },
  locales,
  className,
  prefix,
  suffix,
}: {
  value: number
  format?: Intl.NumberFormatOptions | Format
  locales?: string | string[]
  className?: string
  prefix?: string
  suffix?: string
}) {
  const { theme, reducedMotion } = useTheme()
  const off = theme.motion.preset === 'off' || (reducedMotion && !theme.motion.overrideReducedMotion)
  return (
    <NumberFlow
      value={value}
      className={className}
      prefix={prefix}
      suffix={suffix}
      locales={locales}
      animated={!off}
      format={format as Format}
      transformTiming={{ duration: theme.motion.preset === 'calm' ? 500 : 750, easing: theme.motion.preset === 'calm' ? 'cubic-bezier(.22,1,.36,1)' : 'linear(0, 0.5 12%, 0.93 30%, 1.02 45%, 1)' }}
    />
  )
}
