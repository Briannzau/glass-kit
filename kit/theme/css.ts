import { sceneGuard } from './background'
import { mix, triplet } from './color'
import { backdropPaint } from './ground'
import type { FontId, MotionPreset, Theme } from './types'

// Each font is a CSS variable the app defines (next/font or @font-face). Unloaded fonts fall back to the system stack.
export const FONT_VARS: Record<FontId, string> = {
  geist: 'var(--font-geist-sans, ui-sans-serif)',
  inter: 'var(--font-inter, var(--font-geist-sans, ui-sans-serif))',
  jakarta: 'var(--font-jakarta, var(--font-geist-sans, ui-sans-serif))',
  'space-grotesk': 'var(--font-space-grotesk, var(--font-geist-sans, ui-sans-serif))',
}

export const FONT_LABELS: Record<FontId, string> = { geist: 'Geist', inter: 'Inter', jakarta: 'Plus Jakarta Sans', 'space-grotesk': 'Space Grotesk' }

export const MOTION: Record<MotionPreset, { ease: string; dur: string }> = {
  springy: { ease: 'cubic-bezier(.34,1.56,.64,1)', dur: '.55s' },
  calm: { ease: 'cubic-bezier(.22,1,.36,1)', dur: '.4s' },
  off: { ease: 'linear', dur: '0s' },
}

// The smoky base under dark glass: a step lighter than the ground. Light glass is white.
export const glassBase = (theme: Theme) => (theme.mode === 'dark' ? mix(theme.tokens.background, '#ffffff', 0.86) : '#ffffff')

// Panel style, read from the glass settings: Flat has no blur, Frosted is the heavy blur preset.
export type PanelStyle = 'glass' | 'frosted' | 'flat'
export const panelStyleOf = (g: Theme['glass']): PanelStyle => (g.blur === 0 ? 'flat' : g.blur >= 32 ? 'frosted' : 'glass')

const DENSITY = { compact: { gap: '12px', pad: '12px' }, cozy: { gap: '20px', pad: '18px' } }

// Every token becomes a CSS variable on <html>. styles/glass.css maps these into Tailwind.
export function themeToVars(theme: Theme, reducedMotion = false): Record<string, string> {
  const { tokens: t, glass, motion, layout } = theme
  const preset = reducedMotion && !motion.overrideReducedMotion ? 'off' : motion.preset
  const body = FONT_VARS[layout.font]
  const num = layout.numberFont === 'mono' ? 'var(--font-geist-mono, ui-monospace)' : layout.numberFont === 'display' ? FONT_VARS['space-grotesk'] : body
  const paint = backdropPaint(theme)
  const vars: Record<string, string> = {
    '--bg': t.background,
    '--bg-rgb': triplet(t.background),
    '--ground': paint.ground,
    '--ground-rgb': triplet(paint.ground),
    '--glow-1-rgb': triplet(paint.accents[0]),
    '--glow-2-rgb': triplet(paint.accents[1]),
    '--glow-3-rgb': triplet(paint.accents[2]),
    '--text': t.text,
    '--text-rgb': triplet(t.text),
    '--text-muted': t.textMuted,
    '--surface-tint': t.surfaceTint,
    '--glass-alpha': String(glass.opacity),
    '--glass-base': glassBase(theme),
    '--scene-dim': String(sceneGuard(theme).dim),
    '--glass-blur': `${glass.blur}px`,
    '--glass-saturate': `${glass.saturate}%`,
    '--glass-border-strength': String(glass.borderStrength),
    '--glass-specular': glass.specular ? '1' : '0',
    '--border': t.border,
    '--track': t.track,
    '--focus-ring': t.focusRing,
    '--glow': t.glow,
    '--gradient-primary': t.gradientPrimary,
    '--accent-1': t.accentPrimary,
    '--accent-2': t.accentSecondary,
    '--accent-3': t.accentTertiary,
    '--accent-1-rgb': triplet(t.accentPrimary),
    '--accent-2-rgb': triplet(t.accentSecondary),
    '--accent-3-rgb': triplet(t.accentTertiary),
    '--positive': t.positive,
    '--negative': t.negative,
    '--warning': t.warning,
    '--radius': `${layout.radius}px`,
    '--gap': DENSITY[layout.density].gap,
    '--pad': DENSITY[layout.density].pad,
    '--ease': MOTION[preset].ease,
    '--dur': MOTION[preset].dur,
    '--font-body': body,
    '--font-num': num,
  }
  t.chart.forEach((c, i) => (vars[`--chart-${i + 1}`] = c))
  return vars
}

export const themeAttrs = (theme: Theme, reducedMotion = false) => ({
  'data-mode': theme.mode,
  'data-motion': reducedMotion && !theme.motion.overrideReducedMotion ? 'off' : theme.motion.preset,
  'data-hover-lift': theme.motion.hoverLift ? 'on' : 'off',
  'data-specular': theme.glass.specular ? 'on' : 'off',
  'data-panel': panelStyleOf(theme.glass),
  'data-bg': theme.motion.backgroundLevel ?? 'default',
})

export const THEME_STORAGE_KEY = 'glass.theme.v1'
export const WIDGETS_STORAGE_KEY = 'glass.widgets.v1'
