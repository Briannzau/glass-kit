export type ThemeMode = 'dark' | 'light'

export type ChartPalette = [string, string, string, string, string, string]

export interface ThemeTokens {
  // Base tokens (user-editable)
  background: string
  surfaceTint: string // RGB triplet "255,255,255" for glass fill
  text: string
  accentPrimary: string
  accentSecondary: string
  accentTertiary: string
  positive: string
  negative: string
  warning: string
  chart: ChartPalette
  // Derived tokens (computed unless the user unlinks them)
  textMuted: string
  border: string
  track: string
  focusRing: string
  glow: string
  gradientPrimary: string
}

export type BaseTokenKey = 'background' | 'surfaceTint' | 'text' | 'accentPrimary' | 'accentSecondary' | 'accentTertiary' | 'positive' | 'negative' | 'warning' | 'chart'
export type DerivedTokenKey = Exclude<keyof ThemeTokens, BaseTokenKey>
export type BaseTokens = Pick<ThemeTokens, BaseTokenKey>

export interface GlassSettings {
  opacity: number // 0 to 0.9
  blur: number // px, 0 to 48
  saturate: number // %, 100 to 240
  borderStrength: number // 0 to 1
  specular: boolean // inset top highlight
  refraction: 'off' | 'auto' // 'auto' = SVG displacement on Chromium only
}

export type MotionPreset = 'springy' | 'calm' | 'off'
// The built-ins (mesh-shader needs an opt-in import). Projects add their own with registerBackground(id, Component), so any id is allowed.
export type BuiltinBackground = 'static' | 'blobs' | 'glyph' | 'dots' | 'plain' | 'mesh-shader' | SceneBackground
// The 3D scenes (components/background/scenes). WebGL2, no package.
export type SceneBackground = 'waves' | 'silk' | 'liquid' | 'fluted' | 'horizon' | 'aurora' | 'strands' | 'spiral' | 'tide'
// How a 3D scene is tuned, as multiples of how it ships (1 = as designed).
export interface SceneLook {
  speed: number // 0.2 to 2
  glow: number // 0 to 2
  grain: number // 0 to 2
}
// How much of the background shows. 'off' leaves only the ground color.
export type BackgroundLevel = 'off' | 'subtle' | 'default' | 'vivid'
export type BackgroundKind = BuiltinBackground | (string & {})

export interface MotionSettings {
  preset: MotionPreset
  hoverLift: boolean
  cursorFollow: boolean
  background: BackgroundKind
  // True when the user picked the background; it then survives template switches.
  // Absent on themes saved before this existed (inferred, see theme/background.ts).
  backgroundPinned?: boolean
  // Strength of the background. Absent means 'default'.
  backgroundLevel?: BackgroundLevel
  // Fine-tuning for the 3D scenes. Absent means as designed.
  scene?: SceneLook
  // Set when the user picks a preset while their OS asks for reduced motion.
  overrideReducedMotion?: boolean
}

export type FontId = 'geist' | 'inter' | 'jakarta' | 'space-grotesk'

export interface LayoutSettings {
  density: 'compact' | 'cozy'
  radius: number // 8 to 28
  font: FontId
  numberFont: 'same' | 'mono' | 'display'
}

export interface Theme {
  id: string
  name: string
  templateId: string | null
  mode: ThemeMode
  tokens: ThemeTokens
  unlinked: (keyof ThemeTokens)[]
  glass: GlassSettings
  motion: MotionSettings
  layout: LayoutSettings
}
