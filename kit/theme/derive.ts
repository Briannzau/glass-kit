import { mix, rgba, rotateHue, withLightness } from './color'
import { separate } from './palette'
import type { BaseTokens, ChartPalette, DerivedTokenKey, ThemeMode, ThemeTokens } from './types'

// What each base color feeds, shown as chips in the Theme Studio.
export const TOKEN_DEPENDENTS: Partial<Record<keyof ThemeTokens, string[]>> = {
  accentPrimary: ['focusRing', 'glow', 'gradientPrimary', 'chart[0]', 'active nav pill', 'primary buttons', 'progress fills', 'logo'],
  accentSecondary: ['gradientPrimary', 'chart[1]', 'secondary highlights', 'logo'],
  accentTertiary: ['background blobs', 'chart[2]', 'logo'],
  text: ['textMuted', 'body copy', 'chart labels'],
  surfaceTint: ['border', 'track', 'all glass cards'],
  background: ['page ground', 'globe base'],
  positive: ['gains', 'healthy states'],
  negative: ['losses', 'errors', 'over-limit cells'],
  warning: ['warnings', 'upcoming deadlines'],
}

// Which base token each derived token follows, for "Linked to …" in the Studio.
export const DERIVED_FROM: Record<DerivedTokenKey, keyof ThemeTokens> = {
  textMuted: 'text',
  border: 'surfaceTint',
  track: 'surfaceTint',
  focusRing: 'accentPrimary',
  glow: 'accentPrimary',
  gradientPrimary: 'accentPrimary',
}

export const DERIVED_KEYS = Object.keys(DERIVED_FROM) as DerivedTokenKey[]

export const TOKEN_LABELS: Record<keyof ThemeTokens, string> = {
  background: 'Background',
  surfaceTint: 'Glass tint',
  text: 'Text',
  accentPrimary: 'Accent primary',
  accentSecondary: 'Accent secondary',
  accentTertiary: 'Accent tertiary',
  positive: 'Positive',
  negative: 'Negative',
  warning: 'Warning',
  chart: 'Chart palette',
  textMuted: 'Muted text',
  border: 'Border',
  track: 'Track',
  focusRing: 'Focus ring',
  glow: 'Glow',
  gradientPrimary: 'Primary gradient',
}

const tripletHex = (t: string) => {
  const [r, g, b] = t.split(',').map((n) => Number(n.trim()))
  return `#${[r, g, b].map((n) => Math.max(0, Math.min(255, n || 0)).toString(16).padStart(2, '0')).join('')}`
}

// Six series colors. The first five come from the theme; the sixth complements the primary.
// The hue comes from the theme; palette.ts then moves the colors apart, for color-blind viewers too.
const SERIES_ORDER = [0, 1, 2, 5, 3, 4] // the order viz charts use them in
const picked = new Map<string, ChartPalette>()

export function chartPalette(base: Pick<BaseTokens, 'background' | 'accentPrimary' | 'accentSecondary' | 'accentTertiary' | 'warning' | 'positive'>, mode: ThemeMode): ChartPalette {
  const raw = [base.accentPrimary, base.accentSecondary, base.accentTertiary, base.warning, base.positive, rotateHue(base.accentPrimary, 150)]
  const ladder = mode === 'dark' ? [0.72, 0.6, 0.8, 0.66, 0.52, 0.86] : [0.48, 0.58, 0.38, 0.52, 0.32, 0.66]
  const start = raw.map((c, i) => withLightness(c, ladder[i]))
  const key = [base.background, mode, ...start].join()
  let palette = picked.get(key)
  if (!palette) {
    const apart = separate(SERIES_ORDER.map((i) => start[i]), base.background, mode === 'light')
    palette = start.map((_, i) => apart[SERIES_ORDER.indexOf(i)]) as ChartPalette
    // Dragging a color picker makes a lot of these.
    if (picked.size > 200) picked.clear()
    picked.set(key, palette)
  }
  return [...palette]
}

export function deriveTokens(base: BaseTokens, mode: ThemeMode): Pick<ThemeTokens, DerivedTokenKey> {
  const tint = tripletHex(base.surfaceTint)
  // Dark glass shows its edge with the tint; light glass needs a hint of ink.
  const edge = mode === 'dark' ? tint : base.text
  return {
    textMuted: mix(base.text, base.background, mode === 'dark' ? 0.62 : 0.72),
    border: rgba(edge, mode === 'dark' ? 0.14 : 0.16),
    track: rgba(edge, mode === 'dark' ? 0.1 : 0.11),
    focusRing: base.accentPrimary,
    glow: rgba(base.accentPrimary, mode === 'dark' ? 0.38 : 0.26),
    gradientPrimary: `linear-gradient(135deg, ${base.accentPrimary}, ${base.accentSecondary})`,
  }
}

// Recompute everything that's still linked; unlinked tokens keep the user's value.
export function resolveTokens(tokens: ThemeTokens, mode: ThemeMode, unlinked: (keyof ThemeTokens)[]): ThemeTokens {
  const derived = deriveTokens(tokens, mode)
  const next = { ...tokens }
  for (const key of DERIVED_KEYS) if (!unlinked.includes(key)) next[key] = derived[key]
  if (!unlinked.includes('chart')) next.chart = chartPalette(tokens, mode)
  return next
}
