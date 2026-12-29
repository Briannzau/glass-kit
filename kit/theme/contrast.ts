import { blendOver, contrast, lightness, mix, parseHex, withLightness, type Rgb } from './color'
import { deepGround } from './ground'
import type { Theme } from './types'

export const BODY_MIN = 4.5
export const LARGE_MIN = 3

export interface ContrastReport {
  body: number
  muted: number
  ok: boolean
  warnings: Array<{ token: ContrastToken; ratio: number; min: number }>
}

export type ContrastToken = 'text' | 'textMuted' | 'positive' | 'negative' | 'warning'

// Gains, losses and warnings are printed as small text ("-12% vs last week"), so they are held to
// the body bar too. In light mode the template colors are often too bright for that.
export const SEMANTIC_TOKENS = ['positive', 'negative', 'warning'] as const

// Text sits on glass. Mirrors styles/glass.css: dark glass is the smoky base at twice the opacity + 10% under a faint cool fill;
// light glass is white at opacity + 35% (at most 97%). Measured over the bare ground (the backdrop's brightness
// filter only darkens what is behind dark glass, which helps light text).
const lightFill = (opacity: number) => Math.min(0.97, opacity + 0.35)

export function glassOver(background: string, opacity: number, mode: Theme['mode']): Rgb {
  if (mode === 'light') return blendOver([255, 255, 255], lightFill(opacity), parseHex(deepGround(background)))
  const ground = parseHex(background)
  const base = parseHex(mix(background, '#ffffff', 0.86))
  return blendOver([226, 236, 246], 0.05, blendOver(base, Math.min(1, opacity * 2 + 0.1), ground))
}

// The same panel with something bright behind it: `ground` is what the background paints there.
export function glassOnGround(theme: Theme, ground: Rgb, sceneDim = 1): Rgb {
  const { mode, tokens, glass } = theme
  if (mode === 'light') return blendOver([255, 255, 255], lightFill(glass.opacity), ground)
  // Dark glass dims what is behind it (--glass-dim in glass.css), a little more over a bright scene.
  const dimmed = ground.map((c) => c * 0.78 * sceneDim) as Rgb
  const base = parseHex(mix(tokens.background, '#ffffff', 0.86))
  return blendOver([226, 236, 246], 0.05, blendOver(base, Math.min(1, glass.opacity * 2 + 0.1), dimmed))
}

export function glassSurface(theme: Theme) {
  return glassOver(theme.tokens.background, theme.glass.opacity, theme.mode)
}

export function checkContrast(theme: Theme): ContrastReport {
  const surface = glassSurface(theme)
  const body = contrast(parseHex(theme.tokens.text), surface)
  const muted = contrast(parseHex(theme.tokens.textMuted), surface)
  const warnings: ContrastReport['warnings'] = []
  if (body < BODY_MIN) warnings.push({ token: 'text', ratio: body, min: BODY_MIN })
  // Muted copy is labels and large numbers' captions; hold it to the large-text bar.
  if (muted < LARGE_MIN) warnings.push({ token: 'textMuted', ratio: muted, min: LARGE_MIN })
  for (const token of SEMANTIC_TOKENS) {
    const ratio = contrast(parseHex(theme.tokens[token]), surface)
    if (ratio < BODY_MIN) warnings.push({ token, ratio, min: BODY_MIN })
  }
  return { body, muted, ok: warnings.length === 0, warnings }
}

// Walks a color's lightness away from the surface until it passes. Never blocks a change; this is the "Fix" button.
export function nudgeForContrast(hex: string, surface: [number, number, number], min: number): string {
  const surfaceLight = (Math.max(...surface) + Math.min(...surface)) / 2 / 255
  const direction = surfaceLight > 0.5 ? -1 : 1
  let l = lightness(hex)
  let candidate = hex
  for (let i = 0; i < 40 && contrast(parseHex(candidate), surface) < min; i++) {
    l = Math.min(1, Math.max(0, l + direction * 0.025))
    candidate = withLightness(hex, l)
  }
  return candidate
}
