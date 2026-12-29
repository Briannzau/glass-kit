'use client'

// Settings > Appearance: the one place for the whole look, one short section at a time.
//   Theme            template + light/dark
//   Background       a live stage, stills to try, and controls (BackgroundPicker.tsx)
//   Panels           how glass the cards are
//   Motion and type  motion preset, density, corners and fonts
//   Colors           every token, the chart palette and the contrast guard (for people who want control)
//   Widgets          per-widget default styles (pass `widgets`)
//   Share            export, import, reset
// Every choice applies to the whole app as you click, and saves.
import { useState, useSyncExternalStore } from 'react'
import { Check } from '../icons'
import Switch from '../ui/Switch'
import { useTheme } from './ThemeProvider'
import BackgroundPicker, { THUMB } from './BackgroundPicker'
import { Row, Section, Segmented, Slider } from './controls'
import { StudioColors, StudioLayout, StudioShare } from './ThemeStudio'
import { templatePaint } from '../../theme/ground'
import { applyTemplate } from '../../theme/background'
import { listTemplates, templateVariant, type Template } from '../../theme/templates'
import { panelStyleOf, type PanelStyle } from '../../theme/css'
import type { Theme, ThemeMode } from '../../theme/types'
import { cn } from '../../lib/cn'

export type AppearanceTab = 'theme' | 'background' | 'panels' | 'motion' | 'colors' | 'widgets' | 'share'

const card = 'press relative cursor-pointer overflow-hidden rounded-[calc(var(--radius)*0.6)] text-left ring-offset-2 ring-offset-[var(--bg)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]'
const ring = (on: boolean) => (on ? 'ring-2 ring-[var(--focus-ring)]' : 'ring-1 ring-[var(--border)] hover:ring-[var(--text-muted)]')

// A template as a still swatch: its ground, a glass panel, and its three accents.
function TemplateSwatch({ t, on, onPick }: { t: Template; on: boolean; onPick: () => void }) {
  const glass = t.mode === 'light' ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.08)'
  const { ground, accents, label } = templatePaint(t)
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} className={cn(card, 'flex flex-col', ring(on))} style={{ background: ground, color: label }}>
      <span aria-hidden className="absolute -top-5 -right-5 h-16 w-16 rounded-full blur-xl" style={{ background: accents[0], opacity: 0.55 }} />
      <span aria-hidden className="absolute -bottom-6 left-3 h-14 w-14 rounded-full blur-xl" style={{ background: accents[1], opacity: t.mode === 'light' ? 0.25 : 0.45 }} />
      <span className="relative flex h-16 items-end gap-1.5 p-2">
        <span className="h-10 flex-1 rounded-md border border-white/15 p-1.5" style={{ background: glass }}>
          <span className="block h-1.5 w-2/3 rounded-full opacity-50" style={{ background: t.text }} />
          <span className="mt-1.5 block h-2.5 w-8 rounded-sm" style={{ background: t.accentPrimary }} />
        </span>
        <span className="flex flex-col gap-1">
          {accents.map((c, i) => <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />)}
        </span>
      </span>
      <span className="relative flex items-center justify-between px-2 pb-1.5 text-xs font-semibold">
        {t.name}
        {on && <Check className="h-3.5 w-3.5" />}
      </span>
    </button>
  )
}

function ThemeSection() {
  const { theme, setTheme } = useTheme()
  const pick = (t: Template) => setTheme((prev) => applyTemplate(prev, t))
  const switchMode = (mode: ThemeMode) => {
    const t = theme.templateId ? templateVariant(theme.templateId, mode) : null
    if (t) pick(t)
  }
  return (
    <Section
      title="Theme"
      description="Colors, glass and type. Your background and motion stay when you switch."
      action={<Segmented label="Light or dark" value={theme.mode} onChange={switchMode} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} className="w-40" />}
    >
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {listTemplates().map((base) => {
          const t = templateVariant(base.id, theme.mode)!
          return <TemplateSwatch key={base.id} t={t} on={theme.templateId === base.id} onPick={() => pick(t)} />
        })}
      </div>
      {!theme.templateId && <p className="text-xs text-muted">You are on a custom theme. Pick one above to start from a template again.</p>}
    </Section>
  )
}

// Panels: three presets over the glass settings, with the sliders one click away.
const panelOf = panelStyleOf
function panelPreset(theme: Theme, style: PanelStyle): Theme['glass'] {
  const light = theme.mode === 'light'
  const base = theme.templateId ? templateVariant(theme.templateId, theme.mode)?.glass : undefined
  if (style === 'flat') return { ...theme.glass, opacity: light ? 0.92 : 0.55, blur: 0, specular: false, refraction: 'off' }
  if (style === 'frosted') return { ...theme.glass, opacity: light ? 0.72 : 0.18, blur: 36, specular: true }
  return { ...theme.glass, opacity: base?.[0] ?? (light ? 0.58 : 0.09), blur: Math.min(base?.[1] ?? 24, 30), specular: true }
}
const PANELS: Array<{ id: PanelStyle; label: string; hint: string }> = [
  { id: 'glass', label: 'Glass', hint: 'See the background through your cards' },
  { id: 'frosted', label: 'Frosted', hint: 'Soft blur, more solid' },
  { id: 'flat', label: 'Flat', hint: 'Solid cards, no blur' },
]

function PanelsSection() {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const g = theme.glass
  const current = panelOf(g)
  const set = (patch: Partial<Theme['glass']>) => setTheme((prev) => ({ ...prev, glass: { ...prev.glass, ...patch } }))
  return (
    <Section title="Panels" description="How cards sit over the background." action={<button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="press min-h-9 cursor-pointer rounded-full px-3 text-xs text-muted hover:text-foreground">{open ? 'Hide fine-tuning' : 'Fine-tune'}</button>}>
      <div role="radiogroup" aria-label="Panels" className="grid grid-cols-3 gap-2.5">
        {PANELS.map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={current === p.id} onClick={() => setTheme((prev) => ({ ...prev, glass: panelPreset(prev, p.id) }))} className={cn(card, 'p-2.5', ring(current === p.id))}>
            <span className="relative block h-12 overflow-hidden rounded-md" style={{ background: THUMB.blobs }}>
              <span className="absolute inset-x-2 top-2 bottom-2 rounded-md border border-border" style={{ background: p.id === 'flat' ? 'var(--glass-base)' : `color-mix(in srgb, var(--glass-base) ${p.id === 'frosted' ? 86 : 20}%, transparent)`, backdropFilter: p.id === 'flat' ? undefined : `blur(${p.id === 'frosted' ? 6 : 3}px)`, boxShadow: p.id === 'glass' ? 'inset 1px 1px 0 var(--glass-edge-hi)' : undefined }} />
            </span>
            <span className="mt-1.5 block text-xs font-medium">{p.label}</span>
            <span className="block text-[11px] leading-tight text-muted">{p.hint}</span>
          </button>
        ))}
      </div>
      {open && (
        <div className="rounded-[calc(var(--radius)*0.6)] border border-border p-3">
          <Slider label="Opacity" value={g.opacity} min={0} max={0.9} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => set({ opacity })} />
          <Slider label="Frost (blur)" value={g.blur} min={0} max={48} format={(v) => `${v}px`} onChange={(blur) => set({ blur })} />
          <Slider label="Saturation" value={g.saturate} min={100} max={240} step={5} format={(v) => `${v}%`} onChange={(saturate) => set({ saturate })} />
          <Slider label="Border strength" value={g.borderStrength} min={0} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(borderStrength) => set({ borderStrength })} />
          <Row label="Top highlight" hint="A thin light along the top edge"><Switch label="Top highlight" checked={g.specular} onChange={(specular) => set({ specular })} /></Row>
        </div>
      )}
    </Section>
  )
}

function MotionSection() {
  const { theme, setTheme, reducedMotion } = useTheme()
  const m = theme.motion
  const set = (patch: Partial<Theme['motion']>) => setTheme((prev) => ({ ...prev, motion: { ...prev.motion, ...patch } }))
  return (
    <Section title="Motion" description={reducedMotion ? 'Your device asks for less motion, so it stays off unless you pick Springy or Calm.' : 'How things move when they change.'}>
      <Segmented label="Motion" value={m.preset} onChange={(preset) => set({ preset, overrideReducedMotion: reducedMotion ? preset !== 'off' : m.overrideReducedMotion })} options={[{ value: 'springy', label: 'Springy' }, { value: 'calm', label: 'Calm' }, { value: 'off', label: 'Off' }]} />
      <Row label="Hover lift" hint="Cards rise and glow under the pointer"><Switch label="Hover lift" checked={m.hoverLift} onChange={(hoverLift) => set({ hoverLift })} /></Row>
    </Section>
  )
}

const TABS: Array<{ value: AppearanceTab; label: string }> = [
  { value: 'theme', label: 'Theme' },
  { value: 'background', label: 'Background' },
  { value: 'panels', label: 'Panels' },
  { value: 'motion', label: 'Motion and type' },
  { value: 'colors', label: 'Colors' },
  { value: 'widgets', label: 'Widgets' },
  { value: 'share', label: 'Share' },
]

const onHashChange = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

// Section tabs on top, one short section at a time under them. On wide screens a live preview of real
// widgets sits beside every section but Background, which is its own preview.
export default function Appearance({ preview, widgets, initialTab = 'theme' }: { preview?: React.ReactNode; widgets?: React.ReactNode; initialTab?: AppearanceTab }) {
  // /appearance#background opens that section, until you pick another.
  const hash = useSyncExternalStore(onHashChange, () => window.location.hash.slice(1), () => '')
  const [picked, setTab] = useState<AppearanceTab | null>(null)
  const tabs = widgets ? TABS : TABS.filter((t) => t.value !== 'widgets')
  const tab = picked ?? tabs.find((t) => t.value === hash)?.value ?? initialTab
  const beside = !!preview && tab !== 'background'
  return (
    <div className="space-y-[var(--gap)]">
      <div className="glass overflow-x-auto p-1.5">
        <Segmented label="Appearance sections" value={tab} onChange={setTab} options={tabs} className="min-w-max [&>button]:flex-auto" />
      </div>
      <div className={cn('grid gap-[var(--gap)]', beside && 'xl:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]')}>
        <div className="glass min-w-0 self-start p-[var(--pad)]">
          {tab === 'theme' && <ThemeSection />}
          {tab === 'background' && <BackgroundPicker />}
          {tab === 'panels' && <PanelsSection />}
          {tab === 'motion' && (
            <div className="space-y-7">
              <MotionSection />
              <Section title="Text and shape" description="Density, corners and fonts.">
                <StudioLayout />
              </Section>
            </div>
          )}
          {tab === 'colors' && <StudioColors />}
          {tab === 'widgets' && widgets}
          {tab === 'share' && <StudioShare />}
        </div>
        {beside && (
          <div className="min-w-0 xl:sticky xl:top-16 xl:self-start">
            <p className="glass mb-[var(--gap)] px-[var(--pad)] py-2 text-[13px] font-medium">Live preview <span className="font-normal text-muted">on sample data</span></p>
            {preview}
          </div>
        )}
      </div>
    </div>
  )
}
