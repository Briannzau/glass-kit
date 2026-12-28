'use client'

// A field of small characters drifting in the theme's accents. Plain 2D canvas, no dependency.
// Each cell's brightness comes from three slow sine waves; the pointer leaves a fading trail.
// Glyphs are drawn once per color into a sprite sheet, so a frame is only drawImage calls.
import { useEffect, useRef } from 'react'

const GLYPHS = '01<>/{}[]()=+*#%&$:;~^abcdefxyz'
const CELL = 16
const FRAME_MS = 1000 / 24
const TRAIL_MS = 900
const TRAIL_RADIUS = 96

interface GlyphFieldProps {
  // Quiet cells, bright crests, pointer trail. Hex colors.
  baseColor: string
  crestColor: string
  trailColor: string
  // Hold one frame: motion is off or the tab is hidden.
  still?: boolean
  // Follow the pointer.
  follow?: boolean
  fontSize?: number
  className?: string
  style?: React.CSSProperties
}

// Stable per-cell noise in 0..1, so the field looks the same after a resize.
function cellNoise(col: number, row: number): number {
  let h = Math.imul(col + 1, 374761393) ^ Math.imul(row + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function spriteSheet(colors: string[], fontSize: number, dpr: number): HTMLCanvasElement {
  const sheet = document.createElement('canvas')
  sheet.width = Math.ceil(GLYPHS.length * CELL * dpr)
  sheet.height = Math.ceil(colors.length * CELL * dpr)
  const ctx = sheet.getContext('2d')
  if (!ctx) return sheet
  ctx.scale(dpr, dpr)
  ctx.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  colors.forEach((color, row) => {
    ctx.fillStyle = color
    for (let i = 0; i < GLYPHS.length; i++) ctx.fillText(GLYPHS[i], (i + 0.5) * CELL, (row + 0.5) * CELL)
  })
  return sheet
}

export function GlyphField({ baseColor, crestColor, trailColor, still = false, follow = false, fontSize = 11, className, style }: GlyphFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const sheet = spriteSheet([baseColor, crestColor, trailColor], fontSize, dpr)
    const sprite = CELL * dpr
    let trail: { x: number; y: number; at: number }[] = []
    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let visible = true

    const draw = (now: number) => {
      const t = still ? 4 : now / 1000
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      trail = trail.filter((p) => now - p.at < TRAIL_MS)
      const cols = Math.ceil(width / CELL)
      const rows = Math.ceil(height / CELL)
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const noise = cellNoise(col, row)
          const wave =
            Math.sin(col * 0.11 + t * 0.5) +
            Math.sin(row * 0.17 - t * 0.38 + col * 0.04) +
            Math.sin((col + row) * 0.07 + t * 0.27)
          // 0..1, sharpened so crests stand out and troughs go quiet.
          const level = Math.pow((wave + 3) / 6, 2.4) * (0.45 + noise * 0.55)
          let heat = 0
          for (const p of trail) {
            const d = Math.hypot((col + 0.5) * CELL - p.x, (row + 0.5) * CELL - p.y)
            if (d < TRAIL_RADIUS) heat = Math.max(heat, (1 - d / TRAIL_RADIUS) * (1 - (now - p.at) / TRAIL_MS))
          }
          const alpha = Math.min(1, Math.max(level, heat))
          if (alpha < 0.04) continue
          const color = heat > level ? 2 : level > 0.42 ? 1 : 0
          // Each cell changes its character every few seconds, at its own moment.
          const glyph = Math.floor(noise * 997 + t * 0.35 + noise * 7) % GLYPHS.length
          ctx.globalAlpha = alpha
          ctx.drawImage(sheet, glyph * sprite, color * sprite, sprite, sprite, col * sprite, row * sprite, sprite, sprite)
        }
      }
      ctx.globalAlpha = 1
    }

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      if (now - last < FRAME_MS) return
      last = now
      draw(now)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const start = () => {
      if (!still && visible && !frame) frame = requestAnimationFrame(loop)
    }

    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      draw(performance.now())
    })
    resize.observe(canvas)
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
      else stop()
    })
    onScreen.observe(canvas)

    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      trail.push({ x: e.clientX - box.left, y: e.clientY - box.top, at: performance.now() })
      if (trail.length > 14) trail.shift()
    }
    if (follow && !still) window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      stop()
      resize.disconnect()
      onScreen.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [baseColor, crestColor, trailColor, still, follow, fontSize])

  return <canvas ref={ref} aria-hidden className={className} style={{ width: '100%', height: '100%', ...style }} />
}
