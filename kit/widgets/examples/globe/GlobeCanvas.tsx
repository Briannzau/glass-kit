'use client'

// The cobe globe. Loaded lazily (WebGL), paused off-screen, when the tab is hidden and when motion is off.
import createGlobe from 'cobe'
import { useEffect, useRef } from 'react'
import { useMotionOff, useTheme } from '../../../components/theme/ThemeProvider'
import { parseHex } from '../../../theme/color'
import type { GlobeData } from '../shared'

const rgb = (hex: string): [number, number, number] => parseHex(hex).map((n) => n / 255) as [number, number, number]
// Measured against cobe 2.0.1 so the home point faces the viewer.
const PHI_OFFSET = -0.4
const toPhi = (lon: number) => Math.PI - ((lon * Math.PI) / 180 - Math.PI / 2) + PHI_OFFSET

export default function GlobeCanvas({ data, spin, label }: { data: GlobeData; spin: boolean; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { theme } = useTheme()
  const motionOff = useMotionOff()
  const still = !spin || motionOff

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const t = theme.tokens
    const dark = theme.mode === 'dark'
    const home = data.home
    const max = Math.max(1, ...data.places.map((p) => p.value))
    const markers = data.places.slice(0, 24).map((p, i) => ({ location: [p.lat, p.lon] as [number, number], size: 0.025 + 0.06 * Math.sqrt(p.value / max), id: `place-${i}` }))
    const arcs = home ? data.places.filter((p) => p.label !== home.label).slice(0, 10).map((p, i) => ({ from: [home.lat, home.lon] as [number, number], to: [p.lat, p.lon] as [number, number], id: `arc-${i}` })) : []

    let width = el.offsetWidth
    let phi = home ? toPhi(home.lon) : 0
    let theta = home ? Math.max(-0.6, Math.min(0.6, ((home.lat * Math.PI) / 180) * 0.85)) : 0.25
    let velocity = 0
    let dragging: { x: number; phi: number } | null = null
    let visible = true
    let frame = 0
    const start = performance.now()

    const globe = createGlobe(el, {
      devicePixelRatio: Math.min(2, window.devicePixelRatio || 1),
      width: width * 2,
      height: width * 2,
      phi,
      theta,
      // Light themes get a pale globe with ink land.
      dark: dark ? 1 : 0,
      diffuse: dark ? 1.4 : 0.6,
      mapSamples: 16000,
      mapBrightness: dark ? 9 : 5,
      mapBaseBrightness: dark ? 0.02 : 0,
      baseColor: (dark ? rgb(t.background).map((v) => Math.min(1, v * 0.5 + 0.32)) : rgb(t.accentPrimary).map((v) => v * 0.12 + 0.88)) as [number, number, number],
      markerColor: rgb(t.accentPrimary),
      glowColor: dark ? (rgb(t.accentPrimary).map((v) => v * 0.6) as [number, number, number]) : rgb(t.background),
      arcColor: rgb(t.accentSecondary),
      arcWidth: 0.6,
      arcHeight: 0.25,
      markerElevation: 0.01,
      markers,
      arcs,
      opacity: 0.95,
    })

    const render = (now: number) => {
      frame = requestAnimationFrame(render)
      if (!visible || document.visibilityState === 'hidden') return
      if (!dragging && !still) {
        phi += 0.0025 + velocity
        velocity *= 0.94
      } else if (!dragging) {
        phi += velocity
        velocity *= 0.8
      }
      const seconds = (now - start) / 1000
      // The home point breathes every 1.8s while motion is on.
      const homeSize = home && !still ? 0.05 + 0.04 * (0.5 + 0.5 * Math.sin((seconds / 1.8) * Math.PI * 2)) : 0.07
      globe.update({
        phi,
        theta,
        width: width * 2,
        height: width * 2,
        markers: [...(home ? [{ location: [home.lat, home.lon] as [number, number], size: homeSize, color: (dark ? [1, 1, 1] : rgb(t.text)) as [number, number, number], id: 'home' }] : []), ...markers],
      })
    }
    frame = requestAnimationFrame(render)

    const onResize = () => (width = el.offsetWidth)
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    io.observe(el)
    window.addEventListener('resize', onResize)
    const down = (e: PointerEvent) => {
      dragging = { x: e.clientX, phi }
      el.setPointerCapture(e.pointerId)
      el.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      const next = dragging.phi + (e.clientX - dragging.x) / 180
      velocity = next - phi
      phi = next
    }
    const up = () => {
      dragging = null
      el.style.cursor = 'grab'
    }
    // Keyboard: arrows rotate and tilt.
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') velocity -= 0.05
      else if (e.key === 'ArrowRight') velocity += 0.05
      else if (e.key === 'ArrowUp') theta = Math.max(-0.8, theta - 0.1)
      else if (e.key === 'ArrowDown') theta = Math.min(0.8, theta + 0.1)
      else return
      e.preventDefault()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('keydown', key)
    requestAnimationFrame(() => (el.style.opacity = '1'))

    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      window.removeEventListener('resize', onResize)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('keydown', key)
      globe.destroy()
    }
  }, [data, still, theme.tokens, theme.mode])

  return (
    <canvas
      ref={canvas}
      tabIndex={0}
      aria-label={`${label}. Drag or use arrow keys to rotate.`}
      // Square at any tile size: height leads, width follows, never wider than the column.
      className="mx-auto block aspect-square h-full max-h-[280px] w-auto max-w-full cursor-grab touch-none opacity-0 transition-opacity duration-700 md:max-h-full"
    />
  )
}
