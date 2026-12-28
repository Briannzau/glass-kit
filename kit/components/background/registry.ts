// Backgrounds are pluggable. A background is a React component that fills its parent
// (position: absolute; inset: 0) and reads the theme through props. The four built-ins
// register through this same function (./builtins.tsx and ./mesh.tsx).
//
//   registerBackground('photo', PhotoBackground, { label: 'Photo', hint: 'Your image, dimmed' })
//
// It then shows in the Theme Studio's Background tab and can be saved in a theme.
import type React from 'react'
import { registerBackgroundMeta, unregisterBackgroundMeta, type BackgroundMeta } from '../../theme/background'
import type { Theme } from '../../theme/types'

export interface BackgroundProps {
  theme: Theme
  // True when motion is off (theme preset, or the OS unless overridden) or the tab is hidden: hold still.
  still: boolean
  // True when the theme's cursor follow is on and motion is allowed.
  follow: boolean
}

export type BackgroundComponent = React.ComponentType<BackgroundProps>

const components = new Map<string, BackgroundComponent>()

export function registerBackground(id: string, Component: BackgroundComponent, meta: Omit<BackgroundMeta, 'id'> = { label: id }): void {
  if (!/^[a-z0-9][a-z0-9-]{0,31}$/.test(id)) throw new Error(`Background id "${id}" must be lowercase letters, digits and dashes`)
  components.set(id, Component)
  registerBackgroundMeta({ id, ...meta })
}

export function unregisterBackground(id: string): void {
  components.delete(id)
  unregisterBackgroundMeta(id)
}

export const getBackground = (id: string): BackgroundComponent | null => components.get(id) ?? null
