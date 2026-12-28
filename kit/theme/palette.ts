// Picks chart colors people can tell apart. Each series keeps its hue from the theme and moves along
// lightness (and a little hue) until it separates from the series before it, both in full color and as
// seen with red-green color blindness (Machado et al. 2009, severity 1). Distances are OKLab x 100.
import { contrast, fromHsl, parseHex, toHsl, type Rgb } from './color'

type Vec = [number, number, number]

const PROTAN: Vec[] = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]
const DEUTAN: Vec[] = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]

const linear = (hex: string) => parseHex(hex).map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4)) as Vec
const times = (m: Vec[], v: Vec) => m.map((row) => Math.min(1, Math.max(0, row[0] * v[0] + row[1] * v[1] + row[2] * v[2]))) as Vec

function oklab([r, g, b]: Vec): Vec {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

interface Seen {
  hex: string
  full: Vec
  protan: Vec
  deutan: Vec
}
const see = (hex: string): Seen => {
  const c = linear(hex)
  return { hex, full: oklab(c), protan: oklab(times(PROTAN, c)), deutan: oklab(times(DEUTAN, c)) }
}
const gap = (a: Vec, b: Vec) => 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

export const APART = { full: 15, colorBlind: 8 } as const

// How far apart two colors look, as a share of what's needed: 1 or more is easy to tell apart.
const apart = (a: Seen, b: Seen) => Math.min(gap(a.full, b.full) / APART.full, Math.min(gap(a.protan, b.protan), gap(a.deutan, b.deutan)) / APART.colorBlind)
export const separation = (a: string, b: string) => apart(see(a), see(b))

const HUE_STEPS = [0, -14, 14, -28, 28, -45, 45, -70, 70]

// `wanted` in the order charts use them. Returns the same order.
export function separate(wanted: string[], background: string, light: boolean): string[] {
  const ground: Rgb = parseHex(background)
  const chosen: Seen[] = []
  for (const color of wanted) {
    const [h, s, l] = toHsl(color)
    const options: Array<{ seen: Seen; cost: number }> = []
    for (const turn of s < 0.08 ? [0] : HUE_STEPS) {
      for (let to = light ? 0.2 : 0.42; to <= (light ? 0.62 : 0.9); to += 0.04) {
        const hex = fromHsl(h + turn, s, to)
        if (contrast(parseHex(hex), ground) < 3) continue
        options.push({ seen: see(hex), cost: Math.abs(to - l) * 100 + Math.abs(turn) * 0.7 })
      }
    }
    if (!options.length) options.push({ seen: see(color), cost: 0 })
    options.sort((a, b) => a.cost - b.cost)
    const worst = ({ seen }: { seen: Seen }, others: Seen[]) => Math.min(Infinity, ...others.map((o) => apart(seen, o)))
    // Apart from every earlier series if possible, else from its neighbor, else as far as it gets.
    const pick =
      options.find((o) => worst(o, chosen) >= 1) ??
      options.filter((o) => worst(o, chosen.slice(-1)) >= 1).sort((a, b) => worst(b, chosen) - worst(a, chosen))[0] ??
      options.reduce((a, b) => (worst(b, chosen) > worst(a, chosen) ? b : a))
    chosen.push(pick.seen)
  }
  return chosen.map((c) => c.hex)
}
