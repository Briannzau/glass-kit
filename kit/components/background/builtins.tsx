'use client'

// The built-in backgrounds, the 3D scenes included. Only the mesh shader needs an extra
// package, so it registers from ./mesh.tsx when you import that file.
import { lazy, Suspense, useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { builtinBackgroundMeta, glyphOpacity, sceneGuard, SCENE_KINDS } from '../../theme/background'
import { mix } from '../../theme/color'
import { backdropPaint } from '../../theme/ground'
import type { SceneBackground } from '../../theme/types'
import { registerBackground, type BackgroundProps } from './registry'

// Canvas work loads only when a theme asks for it.
const GlyphField = lazy(() => import('./glyph').then((m) => ({ default: m.GlyphField })))
const SceneCanvas = lazy(() => import('./scenes/SceneCanvas'))

// Soft accent glows. Also the fallback when a theme names a background that isn't registered.
export function StaticGlows() {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(40%_45%_at_12%_18%,rgba(var(--glow-1-rgb),0.2),transparent),radial-gradient(38%_42%_at_88%_82%,rgba(var(--glow-2-rgb),0.15),transparent),radial-gradient(30%_35%_at_70%_10%,rgba(var(--glow-3-rgb),0.1),transparent)] [[data-mode=light]_&]:bg-[radial-gradient(60%_70%_at_8%_12%,rgba(var(--glow-1-rgb),0.75),transparent),radial-gradient(60%_70%_at_92%_90%,rgba(var(--glow-2-rgb),0.65),transparent),radial-gradient(45%_55%_at_75%_5%,rgba(var(--glow-3-rgb),0.5),transparent)]" />
  )
}

// Three soft accent pools. With cursor follow on, they drift slightly against the pointer.
export function Blobs({ follow, still }: BackgroundProps) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 40, damping: 18 })
  const sy = useSpring(y, { stiffness: 40, damping: 18 })
  const ax = useTransform(sx, (v) => v * -24)
  const ay = useTransform(sy, (v) => v * -24)
  const bx = useTransform(sx, (v) => v * 18)
  const by = useTransform(sy, (v) => v * 18)

  useEffect(() => {
    if (!follow) return
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX / window.innerWidth - 0.5)
      y.set(e.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [follow, x, y])

  const blob = 'absolute rounded-full blur-[80px] will-change-transform [[data-mode=light]_&]:blur-[120px]'
  const drift = still ? '' : 'animate-[glass-blob-drift_22s_ease-in-out_infinite_alternate]'
  return (
    <>
      <motion.div style={{ x: ax, y: ay }} className="absolute inset-0">
        <div className={`${blob} ${drift} -top-[10%] -left-[8%] h-[55vmax] w-[55vmax] bg-[rgba(var(--glow-1-rgb),0.34)] [[data-mode=light]_&]:bg-[rgba(var(--glow-1-rgb),0.7)]`} />
      </motion.div>
      <motion.div style={{ x: bx, y: by }} className="absolute inset-0">
        <div className={`${blob} ${drift} [animation-delay:-8s] -right-[10%] -bottom-[15%] h-[50vmax] w-[50vmax] bg-[rgba(var(--glow-2-rgb),0.26)] [[data-mode=light]_&]:bg-[rgba(var(--glow-2-rgb),0.6)]`} />
        <div className={`${blob} ${drift} [animation-delay:-15s] top-[5%] right-[20%] h-[32vmax] w-[32vmax] bg-[rgba(var(--glow-3-rgb),0.2)] [[data-mode=light]_&]:bg-[rgba(var(--glow-3-rgb),0.5)]`} />
      </motion.div>
    </>
  )
}

// A field of characters in the accents, with waves and a cursor trail. Pauses off-screen and in hidden tabs.
export function Glyph({ theme, still, follow }: BackgroundProps) {
  // On a light theme's deep ground, thin characters need a paler ink than the glow behind them.
  const [base, crest, trail] = backdropPaint(theme).accents.map((c) => (theme.mode === 'light' ? mix(c, '#ffffff', 0.4) : c))
  return (
    <>
      <StaticGlows />
      <Suspense fallback={null}>
        {/* Opacity per mode, stepped down by the contrast guard (theme/background.ts). */}
        <GlyphField still={still} follow={follow} baseColor={base} crestColor={crest} trailColor={trail} className="absolute inset-0" style={{ opacity: glyphOpacity(theme) }} />
      </Suspense>
    </>
  )
}

// Nothing but the ground color. The calmest option, and the lightest on a slow machine.
export function Plain() {
  return null
}

// A quiet dot grid in the first accent. With cursor follow on, the dots under the pointer light up.
export function Dots({ follow }: BackgroundProps) {
  const x = useMotionValue(-999)
  const y = useMotionValue(-999)
  useEffect(() => {
    if (!follow) return
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [follow, x, y])
  const mask = useTransform([x, y], ([px, py]) => `radial-gradient(220px circle at ${px}px ${py}px, #000, transparent 70%)`)
  const grid = 'absolute inset-0 [background-size:22px_22px]'
  return (
    <>
      <StaticGlows />
      <div className={`${grid} bg-[radial-gradient(circle,rgba(var(--glow-1-rgb),0.28)_1px,transparent_1.6px)] [[data-mode=light]_&]:bg-[radial-gradient(circle,rgba(255,255,255,0.5)_1px,transparent_1.6px)]`} />
      {follow && <motion.div className={`${grid} bg-[radial-gradient(circle,rgba(var(--glow-2-rgb),0.9)_1.3px,transparent_2px)]`} style={{ WebkitMaskImage: mask, maskImage: mask }} />}
    </>
  )
}

// The 3D scenes. The glow underneath shows while a scene loads, and stays where WebGL2 isn't available.
function sceneBackground(scene: SceneBackground) {
  return function SceneBackdrop({ theme, still, follow }: BackgroundProps) {
    return (
      <>
        <StaticGlows />
        <Suspense fallback={null}>
          {/* Stepped down by the contrast guard (theme/background.ts). */}
          <div className="absolute inset-0" style={{ opacity: sceneGuard(theme).opacity }}>
            <SceneCanvas scene={scene} theme={theme} still={still} follow={follow} />
          </div>
        </Suspense>
      </>
    )
  }
}

let done = false
export function registerBuiltinBackgrounds() {
  if (done) return
  done = true
  registerBackground('static', StaticGlows, builtinBackgroundMeta('static'))
  registerBackground('blobs', Blobs, builtinBackgroundMeta('blobs'))
  registerBackground('glyph', Glyph, builtinBackgroundMeta('glyph'))
  registerBackground('dots', Dots, builtinBackgroundMeta('dots'))
  registerBackground('plain', Plain, builtinBackgroundMeta('plain'))
  for (const id of SCENE_KINDS) registerBackground(id, sceneBackground(id), builtinBackgroundMeta(id))
}

registerBuiltinBackgrounds()
