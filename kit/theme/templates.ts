import { lightness, mix, withLightness } from './color'
import { BODY_MIN, LARGE_MIN, glassOver, nudgeForContrast } from './contrast'
import { resolveTokens } from './derive'
import type { BackgroundKind, FontId, LayoutSettings, Theme, ThemeMode, ThemeTokens } from './types'

export interface Template {
  id: string
  name: string
  mode: ThemeMode
  background: string
  text: string
  accentPrimary: string
  accentSecondary: string
  accentTertiary: string
  positive: string
  negative: string
  warning: string
  glass: [opacity: number, blur: number]
  font: FontId
  numberFont: LayoutSettings['numberFont']
  backdrop: BackgroundKind
  // Corner radius in px (8 to 28). Defaults to 18.
  radius?: number
  // A hand-tuned other-mode version. Without it, flipTemplate derives one.
  pair?: Partial<Omit<Template, 'id' | 'name' | 'mode' | 'pair'>>
}

// The thirteen built-in templates. Each ships in one mode; flipTemplate derives its pair.
export const TEMPLATES: Template[] = [
  { id: 'aurora', name: 'Aurora', mode: 'dark', background: '#07061a', text: '#f5f3ff', accentPrimary: '#a78bfa', accentSecondary: '#22d3ee', accentTertiary: '#f472b6', positive: '#a3e635', negative: '#f472b6', warning: '#fbbf24', glass: [0.09, 24], font: 'inter', numberFont: 'display', backdrop: 'waves' },
  { id: 'prism', name: 'Prism', mode: 'light', background: '#e6e2f6', text: '#140f35', accentPrimary: '#7c5cff', accentSecondary: '#ff4fa3', accentTertiary: '#34b6ff', positive: '#16a34a', negative: '#db2777', warning: '#ea580c', glass: [0.55, 28], font: 'jakarta', numberFont: 'same', backdrop: 'blobs' },
  { id: 'noir', name: 'Noir', mode: 'dark', background: '#050507', text: '#f4f4f5', accentPrimary: '#c6ff3d', accentSecondary: '#ff3ea5', accentTertiary: '#3de0ff', positive: '#c6ff3d', negative: '#ff3ea5', warning: '#ffb13d', glass: [0.035, 16], font: 'geist', numberFont: 'mono', backdrop: 'static', radius: 14 },
  { id: 'sunset', name: 'Sunset', mode: 'dark', background: '#140a12', text: '#fff4ed', accentPrimary: '#fb923c', accentSecondary: '#ec4899', accentTertiary: '#facc15', positive: '#4ade80', negative: '#f43f5e', warning: '#fbbf24', glass: [0.1, 24], font: 'geist', numberFont: 'same', backdrop: 'blobs' },
  { id: 'ocean', name: 'Ocean', mode: 'dark', background: '#04121c', text: '#e6f6ff', accentPrimary: '#22d3ee', accentSecondary: '#3b82f6', accentTertiary: '#a78bfa', positive: '#34d399', negative: '#fb7185', warning: '#fbbf24', glass: [0.08, 22], font: 'geist', numberFont: 'same', backdrop: 'blobs' },
  { id: 'matcha', name: 'Matcha', mode: 'light', background: '#e2ebda', text: '#13210f', accentPrimary: '#16a34a', accentSecondary: '#0891b2', accentTertiary: '#ca8a04', positive: '#15803d', negative: '#dc2626', warning: '#d97706', glass: [0.6, 24], font: 'geist', numberFont: 'same', backdrop: 'blobs' },
  { id: 'candy', name: 'Candy', mode: 'light', background: '#f7e2ed', text: '#2a0f24', accentPrimary: '#ec4899', accentSecondary: '#8b5cf6', accentTertiary: '#06b6d4', positive: '#16a34a', negative: '#e11d48', warning: '#f59e0b', glass: [0.55, 26], font: 'geist', numberFont: 'same', backdrop: 'blobs' },
  // Hand-tuned themes with their own light and dark pairs.
  { id: 'forest', name: 'Forest', mode: 'dark', background: '#0e1913', text: '#effaf1', accentPrimary: '#a3e635', accentSecondary: '#34d399', accentTertiary: '#facc15', positive: '#4ade80', negative: '#fb7185', warning: '#fbbf24', glass: [0.08, 22], font: 'geist', numberFont: 'same', backdrop: 'strands', pair: { background: '#e1ebe0', text: '#11210f', accentPrimary: '#4d7c0f', accentSecondary: '#047857', accentTertiary: '#a16207', positive: '#15803d', negative: '#dc2626', warning: '#b45309' } },
  { id: 'neon', name: 'Neon', mode: 'dark', background: '#09090f', text: '#f7f5ff', accentPrimary: '#e879f9', accentSecondary: '#22d3ee', accentTertiary: '#a3e635', positive: '#a3e635', negative: '#fb7185', warning: '#fbbf24', glass: [0.06, 20], font: 'space-grotesk', numberFont: 'display', backdrop: 'spiral', pair: { background: '#ece4f6', text: '#1d0f2a', accentPrimary: '#a21caf', accentSecondary: '#0e7490', accentTertiary: '#4d7c0f', positive: '#15803d', negative: '#be123c', warning: '#b45309' } },
  { id: 'lavender', name: 'Lavender', mode: 'light', background: '#e6e1f5', text: '#1b1533', accentPrimary: '#6d28d9', accentSecondary: '#db2777', accentTertiary: '#0891b2', positive: '#15803d', negative: '#be123c', warning: '#b45309', glass: [0.58, 26], font: 'jakarta', numberFont: 'same', backdrop: 'silk', pair: { background: '#14111f', text: '#f5f3ff', accentPrimary: '#c4b5fd', accentSecondary: '#f9a8d4', accentTertiary: '#67e8f9', positive: '#86efac', negative: '#fda4af', warning: '#fcd34d' } },
  { id: 'paper', name: 'Paper', mode: 'light', background: '#f0e0d4', text: '#241c14', accentPrimary: '#c2410c', accentSecondary: '#0f766e', accentTertiary: '#7c3aed', positive: '#15803d', negative: '#b91c1c', warning: '#a16207', glass: [0.62, 18], font: 'inter', numberFont: 'same', backdrop: 'dots', radius: 12, pair: { background: '#1a1714', text: '#f7f1e8', accentPrimary: '#fb923c', accentSecondary: '#5eead4', accentTertiary: '#c4b5fd', positive: '#86efac', negative: '#fca5a5', warning: '#fcd34d' } },
  { id: 'contrast', name: 'High contrast', mode: 'dark', background: '#000000', text: '#ffffff', accentPrimary: '#ffe89a', accentSecondary: '#7dd3fc', accentTertiary: '#86efac', positive: '#86efac', negative: '#fca5a5', warning: '#ffe89a', glass: [0.12, 0], font: 'inter', numberFont: 'same', backdrop: 'plain', radius: 10, pair: { background: '#ffffff', text: '#000000', accentPrimary: '#1d4ed8', accentSecondary: '#7c2d12', accentTertiary: '#14532d', positive: '#14532d', negative: '#991b1b', warning: '#7c2d12', glass: [0.95, 0] } },
  { id: 'mono', name: 'Mono', mode: 'dark', background: '#0a0a0a', text: '#fafafa', accentPrimary: '#e4e4e7', accentSecondary: '#a1a1aa', accentTertiary: '#71717a', positive: '#a3e635', negative: '#f87171', warning: '#fbbf24', glass: [0.05, 20], font: 'geist', numberFont: 'mono', backdrop: 'glyph', pair: { background: '#e7e7ea', text: '#17171a', accentPrimary: '#52525b', accentSecondary: '#71717a', accentTertiary: '#3f3f46', positive: '#15803d', negative: '#b91c1c', warning: '#a16207' } },
]

export const DEFAULT_TEMPLATE_ID = 'aurora'

// Project templates sit next to the eight. Registering an id that already exists replaces it.
const registered: Template[] = []

export function registerTemplate(template: Template): void {
  const i = registered.findIndex((t) => t.id === template.id)
  if (i >= 0) registered.splice(i, 1, template)
  else registered.push(template)
}

export function unregisterTemplate(id: string): void {
  const i = registered.findIndex((t) => t.id === id)
  if (i >= 0) registered.splice(i, 1)
}

// Built-ins first (unless overridden), then project templates in registration order.
export const listTemplates = (): Template[] => [...TEMPLATES.map((b) => registered.find((r) => r.id === b.id) ?? b), ...registered.filter((r) => !TEMPLATES.some((b) => b.id === r.id))]

export const getTemplate = (id: string | null | undefined) => listTemplates().find((t) => t.id === id) ?? null

// Dark accents read as neon on black; on a light ground they need to go deeper, and vice versa.
// Light accents are walked down until they hold 3:1 on white, so yellow and cyan stay visible.
const fitAccent = (hex: string, mode: ThemeMode) => {
  const l = lightness(hex)
  if (mode === 'light') return nudgeForContrast(l > 0.55 ? withLightness(hex, 0.48) : hex, [255, 255, 255], LARGE_MIN)
  if (mode === 'dark' && l < 0.5) return withLightness(hex, 0.62)
  return hex
}

// Every template has a counterpart in the other mode: ground and ink swap, glass thickens or thins.
export function flipTemplate(t: Template): Template {
  const mode: ThemeMode = t.mode === 'dark' ? 'light' : 'dark'
  const background = mode === 'light' ? mix(t.accentPrimary, '#e9edf3', 0.1) : mix(t.accentPrimary, '#05040c', 0.06)
  const text = mode === 'light' ? mix(t.accentPrimary, '#0b0a14', 0.12) : mix(t.accentPrimary, '#fafaff', 0.06)
  const fit = (hex: string) => fitAccent(hex, mode)
  return {
    ...t,
    mode,
    background,
    text,
    accentPrimary: fit(t.accentPrimary),
    accentSecondary: fit(t.accentSecondary),
    accentTertiary: fit(t.accentTertiary),
    positive: fit(t.positive),
    negative: fit(t.negative),
    warning: fit(t.warning),
    glass: mode === 'light' ? [0.58, Math.max(t.glass[1], 24)] : [0.09, t.glass[1]],
  }
}

export function templateVariant(id: string, mode: ThemeMode): Template | null {
  const t = getTemplate(id)
  if (!t) return null
  if (t.mode === mode) return t
  if (!t.pair) return flipTemplate(t)
  // A hand-tuned pair keeps the flip's glass unless it names its own.
  return { ...t, glass: flipTemplate(t).glass, ...t.pair, mode }
}

export function themeFromTemplate(t: Template): Theme {
  // Semantic colors are read as small text on glass: walk them until they pass 4.5:1 there.
  const surface = glassOver(t.background, t.glass[0], t.mode)
  const ink = (hex: string) => nudgeForContrast(hex, surface, BODY_MIN)
  const tokens = resolveTokens(
    {
      background: t.background,
      surfaceTint: '255,255,255',
      text: t.text,
      accentPrimary: t.accentPrimary,
      accentSecondary: t.accentSecondary,
      accentTertiary: t.accentTertiary,
      positive: ink(t.positive),
      negative: ink(t.negative),
      warning: ink(t.warning),
    } as ThemeTokens,
    t.mode,
    []
  )
  return {
    id: `${t.id}-${t.mode}`,
    name: t.name,
    templateId: t.id,
    mode: t.mode,
    tokens,
    unlinked: [],
    glass: { opacity: t.glass[0], blur: t.glass[1], saturate: t.mode === 'dark' ? 160 : 140, borderStrength: 0.6, specular: true, refraction: 'off' },
    motion: { preset: 'springy', hoverLift: true, cursorFollow: true, background: t.backdrop },
    layout: { density: 'cozy', radius: t.radius ?? 18, font: t.font, numberFont: t.numberFont },
  }
}

export const defaultTheme = () => themeFromTemplate(getTemplate(DEFAULT_TEMPLATE_ID)!)
