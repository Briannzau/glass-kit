import { blendOver, contrast, parseHex, parseTriplet, type Rgb } from './color'
import { BODY_MIN, glassOnGround, LARGE_MIN } from './contrast'
import { backdropPaint } from './ground'
import { getTemplate, themeFromTemplate, type Template } from './templates'
import type { BackgroundKind, BuiltinBackground, SceneBackground, SceneLook, Theme } from './types'

// The Background picker: any registered background, or "follow the template".
export type BackgroundChoice = BackgroundKind | 'template'

// The built-ins. They register through the same registry as project backgrounds
// (components/background/registry.ts); this list is what the theme engine knows without React.
export const SCENE_KINDS: readonly SceneBackground[] = ['waves', 'silk', 'liquid', 'fluted', 'horizon', 'aurora', 'strands', 'spiral', 'tide']
export const BACKGROUND_KINDS: readonly BuiltinBackground[] = ['static', 'blobs', 'glyph', 'dots', 'plain', 'mesh-shader', ...SCENE_KINDS]

// The 3D scenes' tuning when nobody touched it.
export const AS_DESIGNED: SceneLook = { speed: 1, glow: 1, grain: 1 }

export interface BackgroundMeta {
  id: BackgroundKind
  label: string
  hint?: string
}

const BUILTIN_META: Record<BuiltinBackground, BackgroundMeta> = {
  static: { id: 'static', label: 'Glow', hint: 'Soft accent glows, no movement' },
  blobs: { id: 'blobs', label: 'Blobs', hint: 'Blurred accent pools that drift' },
  glyph: { id: 'glyph', label: 'Glyph', hint: 'A field of characters in your accents, with a cursor trail' },
  dots: { id: 'dots', label: 'Dot grid', hint: 'A quiet grid that lights up under the cursor' },
  plain: { id: 'plain', label: 'Plain', hint: 'Just the ground color' },
  'mesh-shader': { id: 'mesh-shader', label: 'Mesh', hint: 'A slow WebGL color mesh' },
  waves: { id: 'waves', label: 'Flowing waves', hint: 'Heavy cloth rolling away to a ridge, rising under your cursor' },
  silk: { id: 'silk', label: 'Silk', hint: 'Satin folds that catch the light as you move' },
  liquid: { id: 'liquid', label: 'Liquid chrome', hint: 'Polished metal bending the lights of a dark studio' },
  fluted: { id: 'fluted', label: 'Fluted glass', hint: 'Colored light drifting behind ribbed glass' },
  horizon: { id: 'horizon', label: 'Horizon', hint: 'Sunrise from orbit, following your cursor along the rim' },
  aurora: { id: 'aurora', label: 'Aurora', hint: 'Curtains of light that sway and lift' },
  strands: { id: 'strands', label: 'Strands', hint: 'Glass fibers with pulses of light running through' },
  spiral: { id: 'spiral', label: 'Galaxy', hint: 'A spiral of stars and lit dust around a burning core' },
  tide: { id: 'tide', label: 'Tide', hint: 'A night sea of points that swells under the cursor' },
}

// Ids with a component behind them, in picker order. Filled by registerBackground.
const available = new Map<string, BackgroundMeta>()

export function registerBackgroundMeta(meta: BackgroundMeta): void {
  available.set(meta.id, meta)
}

export function unregisterBackgroundMeta(id: string): void {
  available.delete(id)
}

export const listBackgrounds = (): BackgroundMeta[] => [...available.values()]
export const isBackgroundAvailable = (id: string) => available.has(id)

export function backgroundLabel(choice: BackgroundChoice): string {
  if (choice === 'template') return 'Template default'
  return available.get(choice)?.label ?? BUILTIN_META[choice as BuiltinBackground]?.label ?? choice
}

export const isScene = (id: string): id is SceneBackground => (SCENE_KINDS as readonly string[]).includes(id)

export const builtinBackgroundMeta = (id: BuiltinBackground) => BUILTIN_META[id]

// What a template ships with. Custom themes (no template) fall back to blobs.
export function templateBackground(templateId: string | null | undefined): BackgroundKind {
  return getTemplate(templateId)?.backdrop ?? 'blobs'
}

// Old saved themes have no `backgroundPinned`: a background that differs from the template's was a user pick.
export function isBackgroundPinned(theme: Pick<Theme, 'templateId' | 'motion'>): boolean {
  if (typeof theme.motion.backgroundPinned === 'boolean') return theme.motion.backgroundPinned
  return theme.motion.background !== templateBackground(theme.templateId)
}

export function backgroundChoice(theme: Theme): BackgroundChoice {
  return isBackgroundPinned(theme) ? theme.motion.background : 'template'
}

export function setBackground(theme: Theme, choice: BackgroundChoice): Theme {
  if (choice === 'template') return { ...theme, motion: { ...theme.motion, background: templateBackground(theme.templateId), backgroundPinned: false } }
  return { ...theme, motion: { ...theme.motion, background: choice, backgroundPinned: true } }
}

// Picking a template takes its colors, glass and fonts, and keeps the user's motion, density and
// (unless they chose "Template default") their background.
export function applyTemplate(prev: Theme, template: Template): Theme {
  const fresh = themeFromTemplate(template)
  const pinned = isBackgroundPinned(prev)
  return {
    ...fresh,
    motion: {
      ...fresh.motion,
      preset: prev.motion.preset,
      hoverLift: prev.motion.hoverLift,
      cursorFollow: prev.motion.cursorFollow,
      overrideReducedMotion: prev.motion.overrideReducedMotion,
      background: pinned ? prev.motion.background : fresh.motion.background,
      backgroundPinned: pinned,
    },
    layout: { ...fresh.layout, density: prev.layout.density },
  }
}

// How strong the glyph field paints, per mode. The ceiling is what looks right on each ground;
// the guard steps it down until body text on glass still passes with the field's strongest ink,
// assumed solid, under it. Never below the floor.
export const GLYPH_OPACITY = { dark: { max: 0.9, min: 0.5 }, light: { max: 0.85, min: 0.35 } } as const

// Peak coverage of the field: the shader's ink alpha tops out around this.
const GLYPH_PEAK_INK = 0.6

export function glyphOpacity(theme: Theme): number {
  const { max, min } = GLYPH_OPACITY[theme.mode]
  const paint = backdropPaint(theme)
  const bg = parseHex(paint.ground)
  const text = parseHex(theme.tokens.text)
  const tint = parseTriplet(theme.tokens.surfaceTint)
  const inks = paint.accents.map(parseHex)
  const passes = (opacity: number) =>
    inks.every((ink) => {
      const ground = blendOver(ink, opacity * GLYPH_PEAK_INK, bg)
      if (theme.mode === 'light') return contrast(text, glassOnGround(theme, ground)) >= BODY_MIN
      return contrast(text, blendOver(tint, theme.glass.opacity, ground)) >= BODY_MIN && contrast(text, ground) >= LARGE_MIN
    })
  for (let o = max; o > min; o = Math.round((o - 0.05) * 100) / 100) if (passes(o)) return o
  return min
}

// Background strength (Appearance > Background): how much of the effect shows over the ground color.
export const LEVEL_OPACITY = { off: 0, subtle: 0.45, default: 0.75, vivid: 1 } as const
// The 3D scenes bring their own darks, so fading them only turns them gray: they run closer to full.
const SCENE_LEVEL_OPACITY = { off: 0, subtle: 0.5, default: 0.9, vivid: 1 } as const

export function levelOpacity({ motion }: Pick<Theme, 'motion'>): number {
  return (isScene(motion.background) ? SCENE_LEVEL_OPACITY : LEVEL_OPACITY)[motion.backgroundLevel ?? 'default']
}

// The brightest thing a panel can have behind it: an accent, this far on its way to white. Measured
// from renders blurred like the glass does. Only a few scenes have a hot core wide enough to survive it.
export const SCENE_HEAT: Record<SceneBackground, number> = { waves: 0, silk: 0, liquid: 0.35, fluted: 0, horizon: 0.35, aurora: 0, strands: 0.15, spiral: 0.8, tide: 0 }
// ...and how much of it covers the ground.
const SCENE_COVER: Partial<Record<SceneBackground, number>> = { tide: 0.6 }

// How dark the film pass lets a light theme's shadows go, as a share of the ground on screen.
const SCENE_SHADOW = 0.6

// The colors a scene can put behind a panel at its strongest, at a given paint opacity.
export function sceneGrounds(theme: Theme, opacity: number): Rgb[] {
  const scene = theme.motion.background
  if (!isScene(scene)) return []
  const paint = backdropPaint(theme)
  const bg = parseHex(paint.ground)
  const cover = opacity * levelOpacity(theme) * (SCENE_COVER[scene] ?? 1)
  // Dark text has the opposite worst case: the deepest shadow, not the brightest light.
  if (theme.mode === 'light') return [blendOver(bg.map((c) => c * SCENE_SHADOW) as Rgb, cover, bg), ...paint.accents.map((accent) => blendOver(parseHex(accent), cover, bg))]
  const heat = SCENE_HEAT[scene]
  return paint.accents.map((accent) => blendOver(blendOver([255, 255, 255], heat, parseHex(accent)), cover, bg))
}

export interface SceneGuard {
  // How strongly the scene paints.
  opacity: number
  // Extra dimming behind dark glass (--scene-dim), on top of the glass's own.
  dim: number
}

const FULL: SceneGuard = { opacity: 1, dim: 1 }
export const SCENE_FLOOR: SceneGuard = { opacity: 0.4, dim: 0.5 }
const down = (n: number) => Math.round((n - 0.05) * 100) / 100

// Keeps body and muted text on a panel readable with the scene's brightest patch behind it. The panels
// dim first, so the scene stays vivid between them; only then does the scene itself step down.
export function sceneGuard(theme: Theme): SceneGuard {
  if (!isScene(theme.motion.background)) return FULL
  const text = parseHex(theme.tokens.text)
  const muted = parseHex(theme.tokens.textMuted)
  const passes = ({ opacity, dim }: SceneGuard) =>
    sceneGrounds(theme, opacity).every((ground) => {
      const panel = glassOnGround(theme, ground, dim)
      return contrast(text, panel) >= BODY_MIN && contrast(muted, panel) >= LARGE_MIN
    })
  const guard = { ...FULL }
  while (theme.mode === 'dark' && guard.dim > SCENE_FLOOR.dim && !passes(guard)) guard.dim = down(guard.dim)
  while (guard.opacity > SCENE_FLOOR.opacity && !passes(guard)) guard.opacity = down(guard.opacity)
  return guard
}
