'use client'

// Appearance > Background. One large live stage, two strips of stills under it, and the controls
// beside it, so choosing never means scrolling. Pointing at a still tries it on the stage; clicking
// applies it to the app. Arrow keys walk through all of them, in full screen too.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import Backdrop from '../background/Backdrop'
import '../background/builtins'
import { ChevronLeft, ChevronRight, Expand, Shrink } from '../icons'
import Switch from '../ui/Switch'
import { cn } from '../../lib/cn'
import { AS_DESIGNED, backgroundChoice, backgroundLabel, isScene, listBackgrounds, setBackground, templateBackground, type BackgroundMeta } from '../../theme/background'
import type { BackgroundLevel, SceneLook, Theme } from '../../theme/types'
import { Row, Segmented, Slider } from './controls'
import { ThemeScope, useTheme } from './ThemeProvider'

// The 3D scenes show a real still, drawn once in the current colors. Until it's ready (or without
// WebGL2) the tile shows the glow.
function useSceneStills(theme: Theme): Record<string, string> {
  const [stills, setStills] = useState<Record<string, string>>({})
  const { background, accentPrimary, accentSecondary, accentTertiary } = theme.tokens
  const key = [theme.mode, background, accentPrimary, accentSecondary, accentTertiary].join()
  const current = useRef(theme)
  useEffect(() => {
    current.current = theme
  }, [theme])
  useEffect(() => {
    const abort = new AbortController()
    // Dragging a color changes the key many times a second: wait for it to settle.
    const timer = setTimeout(async () => {
      const [{ sceneStills }, { sceneColors, SCENES }] = await Promise.all([import('../background/scenes/stage'), import('../background/scenes')])
      const next = await sceneStills(SCENES, sceneColors(current.current), AS_DESIGNED, 480, 300, abort.signal)
      if (!abort.signal.aborted) setStills(next)
    }, 250)
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [key])
  return stills
}

// A still picture of each simple background, drawn from the current accents. Unknown ids get the glow.
export const THUMB: Record<string, string> = {
  static: 'radial-gradient(60% 70% at 15% 20%, rgba(var(--glow-1-rgb),0.45), transparent), radial-gradient(55% 60% at 90% 85%, rgba(var(--glow-2-rgb),0.35), transparent)',
  blobs: 'radial-gradient(45% 55% at 25% 30%, rgba(var(--glow-1-rgb),0.7), transparent 70%), radial-gradient(40% 50% at 80% 70%, rgba(var(--glow-2-rgb),0.6), transparent 70%), radial-gradient(30% 35% at 70% 15%, rgba(var(--glow-3-rgb),0.5), transparent 70%)',
  glyph: 'repeating-linear-gradient(90deg, rgba(var(--glow-1-rgb),0.35) 0 2px, transparent 2px 7px), repeating-linear-gradient(0deg, transparent 0 5px, rgba(var(--ground-rgb),0.9) 5px 9px)',
  dots: 'radial-gradient(circle, rgba(var(--glow-1-rgb),0.6) 1px, transparent 1.6px) 0 0 / 9px 9px',
  plain: 'none',
  'mesh-shader': 'conic-gradient(from 200deg at 40% 60%, rgba(var(--glow-1-rgb),0.6), rgba(var(--glow-2-rgb),0.6), rgba(var(--glow-3-rgb),0.6), rgba(var(--glow-1-rgb),0.6))',
}

const HOVER_MS = 140
const LEVELS: Array<{ value: BackgroundLevel; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'default', label: 'Default' },
  { value: 'vivid', label: 'Vivid' },
]
const percent = (v: number) => `${Math.round(v * 100)}%`

// A few cards, to judge how text and glass sit on the background.
function SampleCards() {
  const bars = [38, 52, 45, 66, 58, 74, 62, 81, 70, 92, 84, 100]
  return (
    <div aria-hidden className="absolute inset-0 grid grid-cols-2 content-center gap-3 p-5 pb-20 sm:grid-cols-3 sm:px-[8%]">
      {[['Active users', '12.5K', '+8.2% vs last week'], ['Uptime, 30 days', '99.95%', '1 incident, 22 min'], ['Response time', '182 ms', '14 ms faster']].map(([label, value, note], i) => (
        <div key={label} className={cn('glass p-3.5', i === 2 && 'hidden sm:block')}>
          <p className="text-xs text-muted">{label}</p>
          <p className="num mt-1 text-2xl font-semibold tracking-tight">{value}</p>
          <p className="mt-0.5 text-xs text-muted">{note}</p>
        </div>
      ))}
      <div className="glass col-span-full hidden h-36 flex-col p-3.5 sm:flex">
        <p className="text-xs text-muted">Visits by month</p>
        <div className="mt-2 flex min-h-0 flex-1 items-end gap-1.5">
          {bars.map((h, i) => <span key={i} className="flex-1 rounded-t-sm" style={{ height: `${h}%`, background: 'var(--gradient-primary)', opacity: 0.45 + h / 180 }} />)}
        </div>
      </div>
    </div>
  )
}

const stageButton = 'press glass-raised flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-border focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]'

const onFullscreen = (notify: () => void) => {
  document.addEventListener('fullscreenchange', notify)
  return () => document.removeEventListener('fullscreenchange', notify)
}

function BackgroundStage({ theme, shown, trying, position, onStep }: { theme: Theme; shown: BackgroundMeta; trying: boolean; position: string; onStep: (by: number) => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const [cards, setCards] = useState(false)
  const full = useSyncExternalStore(onFullscreen, () => !!document.fullscreenElement, () => false)
  // iPhones have no full screen for page elements.
  const canFill = useSyncExternalStore(onFullscreen, () => !!document.fullscreenEnabled, () => false)
  const fill = () => void (full ? document.exitFullscreen() : frame.current?.requestFullscreen())?.catch(() => {})
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).getAttribute('role') === 'radio') return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      onStep(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  return (
    <div ref={frame} tabIndex={-1} onKeyDown={onKeyDown} className={cn('relative w-full overflow-hidden outline-none', full ? 'h-full' : 'h-[clamp(19rem,calc(100dvh-30rem),46rem)] rounded-[calc(var(--radius)*0.75)] ring-1 ring-[var(--border)]')}>
      <ThemeScope theme={theme} className="absolute inset-0">
        <Backdrop fixed={false} />
        {cards && <SampleCards />}
      </ThemeScope>
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <Segmented label="Preview" value={cards ? 'cards' : 'plain'} onChange={(v) => setCards(v === 'cards')} options={[{ value: 'plain', label: 'Background' }, { value: 'cards', label: 'With cards' }]} className="backdrop-blur-md" />
        {canFill && <button type="button" onClick={fill} aria-label={full ? 'Leave full screen' : 'Full screen'} className={stageButton}>{full ? <Shrink className="h-4 w-4" /> : <Expand className="h-4 w-4" />}</button>}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-[linear-gradient(to_top,rgba(var(--bg-rgb),0.85),rgba(var(--bg-rgb),0.5)_55%,transparent)] p-4 pt-12">
        <div className="min-w-0" aria-live="polite">
          <p className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
            {shown.label}
            <span className="num text-xs font-normal text-muted">{trying ? 'Click to use' : position}</span>
          </p>
          {shown.hint && <p className="text-xs text-muted">{shown.hint}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label="Previous background" onClick={() => onStep(-1)} className={stageButton}><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label="Next background" onClick={() => onStep(1)} className={stageButton}><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  )
}

export default function BackgroundPicker() {
  const { theme, setTheme, reducedMotion } = useTheme()
  const { motion } = theme
  const [trying, setTrying] = useState<string | null>(null)
  const [family, setFamily] = useState<'scenes' | 'simple' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const tiles = useRef<HTMLDivElement>(null)
  const stills = useSceneStills(theme)

  // Scenes first, then the simple ones, in the order they registered.
  const all = listBackgrounds()
  const scenes = all.filter((b) => isScene(b.id))
  const simple = all.filter((b) => !isScene(b.id))
  const order = [...scenes, ...simple]
  // One row of tiles: the kind you're using, until you ask for the other.
  const row = family ?? (isScene(motion.background) ? 'scenes' : 'simple')
  const tilesShown = row === 'scenes' ? scenes : simple
  const at = order.findIndex((b) => b.id === motion.background)
  const shownId = trying ?? motion.background
  const shown = order.find((b) => b.id === shownId) ?? { id: shownId, label: backgroundLabel(shownId) }
  const level = motion.backgroundLevel ?? 'default'
  // On the stage a background always shows, even while the app's own is turned off.
  const stageTheme = useMemo(() => ({ ...theme, motion: { ...motion, background: shownId, backgroundLevel: level === 'off' ? ('default' as const) : level } }), [theme, motion, shownId, level])
  const still = motion.preset === 'off' || (reducedMotion && !motion.overrideReducedMotion)
  const look = motion.scene ?? AS_DESIGNED
  const tuned = look.speed !== 1 || look.glow !== 1 || look.grain !== 1

  // On a phone, slide the row so the one you're using is in view.
  useEffect(() => {
    const box = tiles.current
    const tile = box?.querySelector<HTMLElement>(`[data-id="${motion.background}"]`)
    if (box && tile) box.scrollLeft = tile.offsetLeft - box.offsetLeft - (box.clientWidth - tile.clientWidth) / 2
  }, [motion.background, row])

  const setMotion = (patch: Partial<Theme['motion']>) => setTheme((prev) => ({ ...prev, motion: { ...prev.motion, ...patch } }))
  const setLook = (patch: Partial<SceneLook>) => setMotion({ scene: { ...look, ...patch } })
  const stopTrying = () => {
    clearTimeout(timer.current)
    setTrying(null)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  const pick = (id: string) => {
    stopTrying()
    setTheme((prev) => setBackground(prev, id))
  }
  const step = (from: BackgroundMeta[], by: number) => {
    const next = from[(Math.max(from.findIndex((b) => b.id === motion.background), 0) + by + from.length) % from.length]
    setFamily(null)
    pick(next.id)
    return next.id
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (!by) return
    e.preventDefault()
    const id = step(tilesShown, by)
    tiles.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus()
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-4">
        <BackgroundStage theme={stageTheme} shown={shown} trying={!!trying} position={at < 0 ? '' : `${at + 1} of ${order.length}`} onStep={(by) => step(order, by)} />
        <div className="space-y-2">
          <Segmented label="Kind of background" value={row} onChange={setFamily} options={[{ value: 'scenes', label: '3D' }, { value: 'simple', label: 'Simple' }]} className="w-44" />
          {/* One row that slides sideways on a phone, a full row on anything wider. */}
          <div ref={tiles} role="radiogroup" aria-label="Background" onKeyDown={onKeyDown} onPointerLeave={stopTrying} className="-mx-1 flex snap-x gap-2 overflow-x-auto p-1 md:grid md:grid-cols-8 md:overflow-visible">
          {tilesShown.map((b, i) => {
            const on = b.id === motion.background
            const picture = stills[b.id] ? `center / cover url(${stills[b.id]})` : (THUMB[b.id] ?? THUMB.static)
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-id={b.id}
                tabIndex={on || (i === 0 && !tilesShown.some((x) => x.id === motion.background)) ? 0 : -1}
                onClick={() => pick(b.id)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'mouse') return
                  clearTimeout(timer.current)
                  timer.current = setTimeout(() => setTrying(on ? null : b.id), HOVER_MS)
                }}
                className={cn('press group relative h-20 w-28 shrink-0 cursor-pointer snap-start overflow-hidden rounded-[calc(var(--radius)*0.55)] text-left ring-offset-2 ring-offset-[var(--bg)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] md:h-[5.25rem] md:w-auto', b.id === 'plain' ? 'bg-background' : 'bg-[var(--ground)]', on ? 'ring-2 ring-[var(--focus-ring)]' : 'ring-1 ring-[var(--border)] hover:ring-[var(--text-muted)]')}
              >
                <span aria-hidden className="absolute inset-0 transition-transform duration-300 group-hover:scale-105" style={{ background: picture }} />
                <span className="absolute inset-x-0 bottom-0 truncate bg-[linear-gradient(to_top,rgba(var(--bg-rgb),0.92)_30%,transparent)] px-2 pt-5 pb-1.5 text-xs font-medium">{b.label}</span>
              </button>
            )
          })}
          </div>
        </div>
      </div>
      <div className="min-w-0 space-y-3">
        <div className="space-y-1.5">
          <p className="text-[13px]">Strength</p>
          <Segmented label="Background strength" value={level} onChange={(backgroundLevel) => setMotion({ backgroundLevel })} options={LEVELS} />
        </div>
        {isScene(motion.background) && (
          <div>
            <Slider label="Speed" value={look.speed} min={0.2} max={2} step={0.1} format={percent} onChange={(speed) => setLook({ speed })} />
            <Slider label="Glow" value={look.glow} min={0} max={2} step={0.1} format={percent} onChange={(glow) => setLook({ glow })} />
            <Slider label="Film grain" value={look.grain} min={0} max={2} step={0.1} format={percent} onChange={(grain) => setLook({ grain })} />
            {tuned && <button type="button" onClick={() => setMotion({ scene: undefined })} className="press min-h-9 cursor-pointer rounded-full text-xs text-muted hover:text-foreground">Reset to how it ships</button>}
          </div>
        )}
        <Row label="Follow the cursor" hint="It reacts where you point and click">
          <Switch label="Follow the cursor" checked={motion.cursorFollow} onChange={(cursorFollow) => setMotion({ cursorFollow })} />
        </Row>
        <Row label="Change with the theme" hint={`This theme comes with ${backgroundLabel(templateBackground(theme.templateId))}`}>
          <Switch label="Change with the theme" checked={backgroundChoice(theme) === 'template'} onChange={(on) => setTheme((prev) => setBackground(prev, on ? 'template' : prev.motion.background))} />
        </Row>
        {still && <p className="text-xs text-muted">Motion is off, so backgrounds hold still. Turn it on under Motion.</p>}
      </div>
    </div>
  )
}
