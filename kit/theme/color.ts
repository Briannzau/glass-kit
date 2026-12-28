// Small color math for the theme engine. Hex in, hex or rgb out. No dependencies.

export type Rgb = [number, number, number]

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))

export function parseHex(hex: string): Rgb {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (!/^[0-9a-f]{6}$/i.test(h)) return [0, 0, 0]
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export const isHex = (value: string) => /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())

export function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')).join('')}`
}

export function parseTriplet(triplet: string): Rgb {
  const parts = triplet.split(',').map((p) => Number(p.trim()))
  return parts.length === 3 && parts.every((n) => Number.isFinite(n)) ? (parts as Rgb) : [255, 255, 255]
}

export const triplet = (hex: string) => parseHex(hex).join(',')
export const rgba = (hex: string, alpha: number) => `rgba(${triplet(hex)},${+alpha.toFixed(3)})`

// Mix a into b: weight 1 is all a.
export function mix(a: string, b: string, weight: number): string {
  const [ar, ag, ab] = parseHex(a)
  const [br, bg, bb] = parseHex(b)
  const w = clamp(weight)
  return toHex([ar * w + br * (1 - w), ag * w + bg * (1 - w), ab * w + bb * (1 - w)])
}

export function blendOver(top: Rgb, alpha: number, bottom: Rgb): Rgb {
  const a = clamp(alpha)
  return [top[0] * a + bottom[0] * (1 - a), top[1] * a + bottom[1] * (1 - a), top[2] * a + bottom[2] * (1 - a)]
}

export function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = parseHex(hex).map((n) => n / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

export function fromHsl(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * clamp(l) - 1)) * clamp(s)
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = clamp(l) - c / 2
  const [r, g, b] =
    hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x]
  return toHex([(r + m) * 255, (g + m) * 255, (b + m) * 255])
}

export const lightness = (hex: string) => toHsl(hex)[2]

export function withLightness(hex: string, l: number): string {
  const [h, s] = toHsl(hex)
  return fromHsl(h, s, l)
}

export function rotateHue(hex: string, degrees: number): string {
  const [h, s, l] = toHsl(hex)
  return fromHsl(h + degrees, s, l)
}

// WCAG relative luminance and contrast ratio.
export function luminance([r, g, b]: Rgb): number {
  const channel = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
