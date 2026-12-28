import { isHex } from './color'
import { DERIVED_KEYS, resolveTokens } from './derive'
import { defaultTheme, getTemplate, templateVariant, themeFromTemplate } from './templates'
import type { BackgroundKind, FontId, Theme, ThemeTokens } from './types'

// Any registered or future background id: short, lowercase, dashes. An unknown id falls back to static at render.
const backgroundId = (v: unknown, fallback: BackgroundKind): BackgroundKind => (typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,31}$/.test(v) ? v : fallback)

const num = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback)
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)
const color = (v: unknown, fallback: string) => (typeof v === 'string' && (isHex(v) || /^rgba?\(|gradient\(/.test(v)) ? v : fallback)

const FONTS: readonly FontId[] = ['geist', 'inter', 'jakarta', 'space-grotesk']
const TOKEN_KEYS: (keyof ThemeTokens)[] = ['background', 'surfaceTint', 'text', 'accentPrimary', 'accentSecondary', 'accentTertiary', 'positive', 'negative', 'warning', 'chart', ...DERIVED_KEYS]

// Anything read from storage, a server or a share string goes through here,
// so a bad or old value falls back to the template default instead of breaking the page.
export function normalizeTheme(input: unknown): Theme {
  if (!input || typeof input !== 'object') return defaultTheme()
  const raw = input as Partial<Theme>
  const template = getTemplate(raw.templateId)
  const base = template ? themeFromTemplate(template) : defaultTheme()
  const mode = oneOf(raw.mode, ['dark', 'light'] as const, base.mode)
  const rt = (raw.tokens ?? {}) as Partial<ThemeTokens>
  const unlinked = Array.isArray(raw.unlinked) ? raw.unlinked.filter((k): k is keyof ThemeTokens => TOKEN_KEYS.includes(k as keyof ThemeTokens)) : []

  const tokens = { ...base.tokens }
  for (const key of TOKEN_KEYS) {
    if (key === 'chart') {
      if (Array.isArray(rt.chart) && rt.chart.length === 6) tokens.chart = rt.chart.map((c, i) => color(c, base.tokens.chart[i])) as ThemeTokens['chart']
    } else if (key === 'surfaceTint') {
      if (typeof rt.surfaceTint === 'string' && /^\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*$/.test(rt.surfaceTint)) tokens.surfaceTint = rt.surfaceTint.replace(/\s/g, '')
    } else {
      tokens[key] = color(rt[key], base.tokens[key])
    }
  }
  // Themes saved before the semantic contrast fix carry the template's raw positive/negative/warning.
  // Swap those (and only those, not the user's own picks) for the contrast-safe template values.
  const variant = template ? templateVariant(template.id, mode) : null
  if (variant) {
    const fresh = themeFromTemplate(variant)
    for (const key of ['positive', 'negative', 'warning'] as const) {
      if (tokens[key].toLowerCase() === variant[key].toLowerCase()) tokens[key] = fresh.tokens[key]
    }
  }

  const g = raw.glass ?? base.glass
  const m = raw.motion ?? base.motion
  const l = raw.layout ?? base.layout
  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 64) : base.id,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : base.name,
    templateId: template?.id ?? null,
    mode,
    tokens: resolveTokens(tokens, mode, unlinked),
    unlinked,
    glass: {
      opacity: num(g.opacity, 0, 0.9, base.glass.opacity),
      blur: num(g.blur, 0, 48, base.glass.blur),
      saturate: num(g.saturate, 100, 240, base.glass.saturate),
      borderStrength: num(g.borderStrength, 0, 1, base.glass.borderStrength),
      specular: bool(g.specular, base.glass.specular),
      refraction: oneOf(g.refraction, ['off', 'auto'] as const, 'off'),
    },
    motion: {
      preset: oneOf(m.preset, ['springy', 'calm', 'off'] as const, base.motion.preset),
      hoverLift: bool(m.hoverLift, base.motion.hoverLift),
      cursorFollow: bool(m.cursorFollow, base.motion.cursorFollow),
      background: backgroundId(m.background, base.motion.background),
      overrideReducedMotion: bool(m.overrideReducedMotion, false),
      ...(typeof m.backgroundPinned === 'boolean' ? { backgroundPinned: m.backgroundPinned } : {}),
      ...(m.backgroundLevel ? { backgroundLevel: oneOf(m.backgroundLevel, ['off', 'subtle', 'default', 'vivid'] as const, 'default') } : {}),
      ...(m.scene && typeof m.scene === 'object' ? { scene: { speed: num(m.scene.speed, 0.2, 2, 1), glow: num(m.scene.glow, 0, 2, 1), grain: num(m.scene.grain, 0, 2, 1) } } : {}),
    },
    layout: {
      density: oneOf(l.density, ['compact', 'cozy'] as const, base.layout.density),
      radius: num(l.radius, 8, 28, base.layout.radius),
      font: oneOf(l.font, FONTS, base.layout.font),
      numberFont: oneOf(l.numberFont, ['same', 'mono', 'display'] as const, base.layout.numberFont),
    },
  }
}

// Share strings: compact base64 of the JSON. Import runs through normalizeTheme.
export function encodeTheme(theme: Theme): string {
  const json = JSON.stringify({ ...theme, v: 1 })
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeTheme(code: string): Theme | null {
  try {
    const b64 = code.trim().replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    return normalizeTheme(JSON.parse(json))
  } catch {
    return null
  }
}
