'use client'

import { useEffect, useRef } from 'react'
import { AS_DESIGNED } from '../../../theme/background'
import type { SceneBackground, Theme } from '../../../theme/types'
import { sceneColors, SCENES } from './index'
import { mountStage, type Stage, type StageState } from './stage'

interface SceneCanvasProps {
  scene: SceneBackground
  theme: Theme
  still: boolean
  follow: boolean
}

// Mounts the scene once and feeds it changes, so a new theme recolors it without a restart.
export default function SceneCanvas({ scene, theme, still, follow }: SceneCanvasProps) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const latest = useRef<StageState | null>(null)

  useEffect(() => {
    latest.current = { still, follow, colors: sceneColors(theme), look: theme.motion.scene ?? AS_DESIGNED }
    stage.current?.update(latest.current)
  }, [still, follow, theme])

  useEffect(() => {
    if (!host.current || !latest.current) return
    stage.current = mountStage(host.current, SCENES[scene], latest.current)
    return () => {
      stage.current?.destroy()
      stage.current = null
    }
  }, [scene])

  return <div ref={host} aria-hidden data-scene={scene} className="absolute inset-0" />
}
