'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { mix } from '../../../theme/color'
import { deepGround } from '../../../theme/ground'
import type { SceneBackground, SceneLook } from '../../../theme/types'
import { SCENES, stageColors } from './index'
import { mountStage, type Stage, type StageState } from './stage'

export interface LiveBackgroundProps extends Partial<SceneLook> {
  scene?: SceneBackground
  // Hex. One color is enough: the others follow it.
  colors?: readonly [string, string?, string?]
  // Hex. The ground the scene is developed on. With `light`, its hue at full strength.
  background?: string
  // Daylight: a deep colored ground instead of a near-black one.
  light?: boolean
  // Follow the pointer.
  follow?: boolean
  // Hold one frame. Always on for people who ask for reduced motion.
  still?: boolean
  className?: string
  style?: React.CSSProperties
}

// Any 3D scene on its own: no provider, no theme, no stylesheet, no package but React. It fills its
// nearest positioned parent.
//
//   <div style={{ position: 'relative', height: 480 }}>
//     <LiveBackground scene="waves" colors={['#a3e635']} />
//   </div>
export default function LiveBackground({ scene = 'waves', colors = ['#a78bfa', '#22d3ee', '#f472b6'], background, light = false, follow = true, still = false, speed = 1, glow = 1, grain = 1, className, style }: LiveBackgroundProps) {
  const host = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const latest = useRef<StageState | null>(null)
  const [reduced, setReduced] = useState(false)
  const [a, b = a, c = b] = colors
  const page = background ?? (light ? mix(a, '#ffffff', 0.2) : '#050507')
  const ground = light ? deepGround(page) : page
  const state = useMemo<StageState>(() => ({ still: still || reduced, follow: follow && !still && !reduced, colors: stageColors(page, [a, b, c], light), look: { speed, glow, grain } }), [still, reduced, follow, page, a, b, c, light, speed, glow, grain])

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setReduced(mq.matches)
    read()
    mq.addEventListener('change', read)
    return () => mq.removeEventListener('change', read)
  }, [])

  useEffect(() => {
    latest.current = state
    stage.current?.update(state)
  }, [state])

  useEffect(() => {
    if (!host.current || !latest.current) return
    stage.current = mountStage(host.current, SCENES[scene], latest.current)
    return () => {
      stage.current?.destroy()
      stage.current = null
    }
  }, [scene])

  return <div ref={host} aria-hidden data-scene={scene} className={className} style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', background: ground, ...style }} />
}
