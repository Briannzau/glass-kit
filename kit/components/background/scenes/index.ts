import { parseHex } from '../../../theme/color'
import type { SceneBackground, Theme } from '../../../theme/types'
import { aurora } from './aurora'
import { fluted } from './fluted'
import { horizon } from './horizon'
import { liquid } from './liquid'
import { silk } from './silk'
import { spiral } from './spiral'
import type { Rgb, Scene, StageColors } from './stage'
import { strands } from './strands'
import { tide } from './tide'
import { waves } from './waves'

export const SCENES: Record<SceneBackground, Scene> = { waves, silk, liquid, fluted, horizon, aurora, strands, spiral, tide }

const unit = (hex: string): Rgb => {
  const [r, g, b] = parseHex(hex)
  return [r / 255, g / 255, b / 255]
}

export const stageColors = (background: string, [a, b, c]: readonly [string, string, string], light: boolean): StageColors => ({ background: unit(background), accents: [unit(a), unit(b), unit(c)], light })

export const sceneColors = ({ tokens, mode }: Pick<Theme, 'tokens' | 'mode'>) =>
  stageColors(tokens.background, [tokens.accentPrimary, tokens.accentSecondary, tokens.accentTertiary], mode === 'light')
