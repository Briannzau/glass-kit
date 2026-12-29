import { fromHsl, lightness, luminance, parseHex, toHsl, withLightness } from './color'
import type { Theme } from './types'

// What a background paints with: the ground it starts from and the colors of its light.
export interface Paint {
  ground: string
  accents: [string, string, string]
}

// Light panels need something deep to stand out from. The ground is the page color at full strength:
// same hue, more color, and dark enough that white glass reads as a lit surface above it. Depth is
// measured as luminance, so a blue ground and a green one look equally deep.
export const GROUND_LUMINANCE = 0.13

export function deepGround(background: string): string {
  const [h, s] = toHsl(background)
  const color = Math.min(0.62, s * 1.4)
  let low = 0
  let high = 1
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2
    if (luminance(parseHex(fromHsl(h, color, mid))) < GROUND_LUMINANCE) low = mid
    else high = mid
  }
  return fromHsl(h, color, low)
}

// Light-theme accents are ink-dark so they read on white. As light in a background they have to glow.
const glowing = (accent: string) => (lightness(accent) < 0.66 ? withLightness(accent, 0.66) : accent)

export function paintFor(background: string, accents: readonly [string, string, string], light: boolean): Paint {
  const [a, b, c] = accents
  return light ? { ground: deepGround(background), accents: [glowing(a), glowing(b), glowing(c)] } : { ground: background, accents: [a, b, c] }
}

// A template as it will look, for swatches. White reads on every painted light ground.
export function templatePaint(t: { mode: Theme['mode']; background: string; text: string; accentPrimary: string; accentSecondary: string; accentTertiary: string; backdrop: string }): Paint & { label: string } {
  const deep = t.mode === 'light' && t.backdrop !== 'plain'
  return { ...paintFor(t.background, [t.accentPrimary, t.accentSecondary, t.accentTertiary], deep), label: deep ? '#ffffff' : t.text }
}

export const backdropPaint = ({ tokens, mode }: Pick<Theme, 'tokens' | 'mode'>): Paint =>
  paintFor(tokens.background, [tokens.accentPrimary, tokens.accentSecondary, tokens.accentTertiary], mode === 'light')
