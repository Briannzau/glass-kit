// A small WebGL2 stage for the 3D backgrounds. No library: scenes are shaders that write light, points
// and lines build themselves from gl_VertexID and gl_InstanceID, and the film pass develops the frame.
// The stage owns the canvas, the clock, the pointer, the resolution and the cleanup.
import type { SceneLook } from '../../../theme/types'
import { DEVELOP, FILM_VERTEX, GROW, SHRINK } from './film'
import { FRAME_VERTEX, HEADER } from './glsl'

export type Rgb = readonly [number, number, number]

export interface StageColors {
  background: Rgb
  accents: readonly [Rgb, Rgb, Rgb]
  light: boolean
}

// Without a vertex shader a pass covers the frame. Every pass adds its `light` to the ones before.
export interface Pass {
  fragment: string
  vertex?: string
  mode?: 'strip' | 'points'
  // Vertices per instance and how many instances. Phones get `phone` instances when set.
  vertices?: number
  instances?: number
  phone?: number
}

export interface Scene {
  passes: Pass[]
  // Most pixels to shade per frame. Lower for scenes that do heavy work per pixel.
  maxPixels: number
}

export interface StageState {
  still: boolean
  follow: boolean
  colors: StageColors
  look: SceneLook
}

export interface Stage {
  update(state: StageState): void
  destroy(): void
}

// The moment a still background shows: past the start, so every scene is fully formed.
const STILL_TIME = 12
const REVEAL_SECONDS = 1.1
const SLOW_FRAME_MS = 22
const SAMPLE_FRAMES = 45
const BLOOM_LEVELS = 6
const NO_PULSE = { x: 0, y: 0, age: 99 }

interface Program {
  program: WebGLProgram
  at: (name: string) => WebGLUniformLocation | null
}

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram()!
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Background shader failed: ${shaders.map((s) => gl.getShaderInfoLog(s)).find(Boolean) || gl.getProgramInfoLog(program)}`)
  }
  shaders.forEach((s) => gl.deleteShader(s))
  const found = new Map<string, WebGLUniformLocation | null>()
  return {
    program,
    at: (name) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name))
      return found.get(name)!
    },
  }
}

interface Shot {
  time: number
  pointer: { x: number; y: number; hover: number }
  pulse: { x: number; y: number; age: number }
  reveal: number
  scale: number
  phone: boolean
  colors: StageColors
  look: SceneLook
}

interface Target {
  texture: WebGLTexture
  buffer: WebGLFramebuffer
  width: number
  height: number
}

const linear = ([r, g, b]: Rgb): [number, number, number] => [r ** 2.2, g ** 2.2, b ** 2.2]

// Accents are picked to work as flat UI color. As light they need purer color, or everything they
// touch turns to milk: drain most of the gray they carry.
const asLight = (accent: Rgb): [number, number, number] => {
  const [r, g, b] = linear(accent)
  const gray = Math.min(r, g, b) * 0.72
  const lift = Math.max(r, g, b) / Math.max(Math.max(r, g, b) - gray, 1e-3)
  return [(r - gray) * lift, (g - gray) * lift, (b - gray) * lift]
}

// Draws scenes into the context's canvas: light into a float texture, bloom, then the developed frame.
function createRenderer(gl: WebGL2RenderingContext) {
  // Half floats keep light past 1. Without them a scene still draws, with flatter highlights.
  const float = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
  gl.bindVertexArray(gl.createVertexArray())
  const shrink = link(gl, FILM_VERTEX, SHRINK)
  const grow = link(gl, FILM_VERTEX, GROW)
  const develop = link(gl, FILM_VERTEX, DEVELOP)
  let targets: Target[] = []

  const free = () => {
    for (const t of targets) {
      gl.deleteTexture(t.texture)
      gl.deleteFramebuffer(t.buffer)
    }
    targets = []
  }

  // targets[0] holds the scene, each one after it is half the size of the last.
  const resize = () => {
    free()
    let { width, height } = gl.canvas
    for (let i = 0; i <= BLOOM_LEVELS; i++) {
      const texture = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, texture)
      if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value)
      const buffer = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      targets.push({ texture, buffer, width, height })
      width = Math.max(1, width >> 1)
      height = Math.max(1, height >> 1)
    }
  }

  const into = (target: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null)
    gl.viewport(0, 0, target?.width ?? gl.canvas.width, target?.height ?? gl.canvas.height)
  }

  const filter = ({ program, at }: Program, from: Target, to: Target, reach: number) => {
    into(to)
    gl.useProgram(program)
    gl.bindTexture(gl.TEXTURE_2D, from.texture)
    gl.uniform1i(at('uFrom'), 0)
    gl.uniform2f(at('uStep'), reach / from.width, reach / from.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const compile = (scene: Scene) => scene.passes.map((pass) => ({ pass, ...link(gl, HEADER + (pass.vertex ?? FRAME_VERTEX), `${HEADER}${pass.vertex ? '' : 'in vec2 vUv;\n'}out vec4 color;\nvec3 light;\n${pass.fragment.replace('void main()', 'void shade()')}\nvoid main() { shade(); color = vec4(max(light, 0.0), 1.0); }`) }))

  const paint = (programs: ReturnType<typeof compile>, shot: Shot) => {
    const { width, height } = gl.canvas
    const { colors, pointer, pulse, look } = shot
    const background = linear(colors.background)
    gl.activeTexture(gl.TEXTURE0)
    into(targets[0])
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    for (const { pass, program, at } of programs) {
      gl.useProgram(program)
      gl.uniform1f(at('uTime'), shot.time)
      gl.uniform2f(at('uSize'), width, height)
      gl.uniform2f(at('uPointer'), pointer.x, pointer.y)
      gl.uniform1f(at('uHover'), pointer.hover)
      gl.uniform3f(at('uPulse'), pulse.x, pulse.y, pulse.age)
      gl.uniform3fv(at('uBg'), background)
      colors.accents.forEach((c, i) => gl.uniform3fv(at(`uA${i + 1}`), asLight(c)))
      gl.uniform1f(at('uLight'), colors.light ? 1 : 0)
      gl.uniform1f(at('uScale'), shot.scale)
      const mode = pass.mode === 'points' ? gl.POINTS : pass.mode === 'strip' ? gl.TRIANGLE_STRIP : gl.TRIANGLES
      gl.drawArraysInstanced(mode, 0, pass.vertices ?? 3, (shot.phone && pass.phone) || pass.instances || 1)
    }
    gl.disable(gl.BLEND)
    for (let i = 0; i < BLOOM_LEVELS; i++) filter(shrink, targets[i], targets[i + 1], 1)
    gl.enable(gl.BLEND)
    for (let i = BLOOM_LEVELS; i > 1; i--) filter(grow, targets[i], targets[i - 1], 1)
    gl.disable(gl.BLEND)

    into(null)
    const { program, at } = develop
    gl.useProgram(program)
    gl.bindTexture(gl.TEXTURE_2D, targets[0].texture)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, targets[1].texture)
    gl.uniform1i(at('uFrom'), 0)
    gl.uniform1i(at('uBloom'), 1)
    gl.uniform3fv(at('uBg'), background)
    gl.uniform2f(at('uSize'), width, height)
    gl.uniform1f(at('uLight'), colors.light ? 1 : 0)
    gl.uniform1f(at('uGlow'), look.glow)
    gl.uniform1f(at('uGrain'), look.grain)
    gl.uniform1f(at('uReveal'), shot.reveal)
    // Grain runs at film speed, not display speed.
    gl.uniform1f(at('uFrame'), Math.floor(shot.time * 24) % 4096)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  return { compile, paint, resize }
}

const release = (gl: WebGL2RenderingContext) => gl.getExtension('WEBGL_lose_context')?.loseContext()

// One still of each scene, for pickers. A single context draws them one per frame, so a page full of
// previews never holds a row of live canvases. Resolves to nothing where WebGL2 isn't available.
export async function sceneStills(scenes: Record<string, Scene>, colors: StageColors, look: SceneLook, width: number, height: number, signal: AbortSignal): Promise<Record<string, string>> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true })
  if (!gl) return {}
  const stills: Record<string, string> = {}
  try {
    const renderer = createRenderer(gl)
    renderer.resize()
    for (const [id, scene] of Object.entries(scenes)) {
      await new Promise(requestAnimationFrame)
      if (signal.aborted) break
      const programs = renderer.compile(scene)
      renderer.paint(programs, { time: STILL_TIME, pointer: { x: 0, y: 0, hover: 0 }, pulse: NO_PULSE, reveal: 1, scale: 0.7, phone: false, colors, look })
      stills[id] = canvas.toDataURL('image/webp', 0.9)
      for (const { program } of programs) gl.deleteProgram(program)
    }
  } catch (error) {
    console.warn(error)
  }
  release(gl)
  return stills
}

// Largest scale (drawing buffer px per CSS px) that stays inside the scene's pixel budget.
export function fitScale(width: number, height: number, dpr: number, maxPixels: number): number {
  if (width <= 0 || height <= 0) return 1
  return Math.min(dpr, 2, Math.sqrt(maxPixels / (width * height)))
}

// Mounts a scene in `host`. Returns null when WebGL2 isn't there, so the caller keeps its CSS fallback.
export function mountStage(host: HTMLElement, scene: Scene, initial: StageState): Stage | null {
  // A fresh canvas per mount: a canvas whose context was released can't be used again.
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null

  let state = initial
  let renderer: ReturnType<typeof createRenderer>
  let programs: ReturnType<typeof renderer.compile>
  const build = () => {
    renderer = createRenderer(gl)
    programs = renderer.compile(scene)
  }
  try {
    build()
  } catch (error) {
    console.warn(error)
    release(gl)
    return null
  }
  host.appendChild(canvas)

  let width = 0
  let height = 0
  let scale = 1
  // Drops below 1 when the machine can't keep up.
  let quality = 1
  let frame = 0
  let last = 0
  let time = STILL_TIME
  let visible = true
  let lost = false
  const target = { x: 0, y: 0 }
  const pointer = { x: 0, y: 0, hover: 0 }
  let hovering = false
  const pulse = { ...NO_PULSE }
  let reveal = 0

  // Frame-time sampling. One step down is kept only if it made frames faster: a display capped at
  // 30 fps (battery saver) would otherwise lose sharpness for nothing.
  let samples = 0
  let sum = 0
  let before = 0
  let settled = false

  const resize = () => {
    scale = fitScale(width, height, window.devicePixelRatio || 1, scene.maxPixels) * quality
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    renderer.resize()
  }

  const draw = () => {
    if (lost || !width || !height) return
    renderer.paint(programs, { time, pointer, pulse, reveal: state.still ? 1 : reveal, scale, phone: width < 640, colors: state.colors, look: state.look })
  }

  const sample = (ms: number) => {
    // A long gap is a stall or a background tab, not the scene.
    if (settled || ms > 250) return
    sum += ms
    if (++samples < SAMPLE_FRAMES) return
    const average = sum / samples
    samples = 0
    sum = 0
    if (before && average > before * 0.87) {
      quality = Math.min(1, quality / 0.75)
      settled = true
      resize()
    } else if (average > SLOW_FRAME_MS && quality > 0.45) {
      before = average
      quality *= 0.75
      resize()
    } else {
      settled = true
    }
  }

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop)
    const ms = last ? now - last : 16
    last = now
    sample(ms)
    const step = Math.min(ms, 50) / 1000
    time += step * state.look.speed
    pulse.age += step
    reveal = Math.min(1, reveal + step / REVEAL_SECONDS)
    const ease = 1 - Math.exp(-step * 5)
    pointer.x += (target.x - pointer.x) * ease
    pointer.y += (target.y - pointer.y) * ease
    pointer.hover += ((hovering ? 1 : 0) - pointer.hover) * ease
    draw()
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
  }
  const sync = () => {
    if (!state.still && visible && !lost) {
      if (!frame) frame = requestAnimationFrame(loop)
    } else {
      stop()
      draw()
    }
  }

  const onMove = (e: PointerEvent) => {
    if (!state.follow || !width || !height) return
    const box = canvas.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 2 - 1
    const y = 1 - ((e.clientY - box.top) / box.height) * 2
    hovering = Math.abs(x) <= 1 && Math.abs(y) <= 1
    if (!hovering) return
    // Coming in from outside, start where the pointer is instead of sweeping over from the middle.
    if (pointer.hover < 0.02) {
      pointer.x = x
      pointer.y = y
    }
    target.x = x
    target.y = y
    if (e.type === 'pointerdown') Object.assign(pulse, { x, y, age: 0 })
  }
  const onLeave = () => {
    hovering = false
  }
  const onLost = (e: Event) => {
    e.preventDefault()
    lost = true
    stop()
  }
  const onRestored = () => {
    lost = false
    build()
    renderer.resize()
    sync()
  }

  const sizes = new ResizeObserver(() => {
    width = host.clientWidth
    height = host.clientHeight
    resize()
    draw()
  })
  sizes.observe(host)
  const onScreen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  onScreen.observe(host)
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  sync()

  return {
    update(next) {
      state = next
      if (!next.follow) hovering = false
      sync()
    },
    destroy() {
      stop()
      sizes.disconnect()
      onScreen.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      canvas.remove()
      // Browsers cap live WebGL contexts, so give this one back right away.
      release(gl)
    },
  }
}
