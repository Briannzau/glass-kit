'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, Copy, Droplets, Image, Link2, Link2Off, RotateCcw, Square, Type, Upload, Wand2, Waves } from '../icons'
import Switch from '../ui/Switch'
import { supportsRefraction } from './Refraction'
import { useTheme } from './ThemeProvider'
import { Row, Section, Segmented, Slider } from './controls'
import { templatePaint } from '../../theme/ground'
import { isHex } from '../../theme/color'
import { checkContrast, glassSurface, nudgeForContrast, BODY_MIN, LARGE_MIN } from '../../theme/contrast'
import { FONT_LABELS } from '../../theme/css'
import { DERIVED_FROM, DERIVED_KEYS, TOKEN_DEPENDENTS, TOKEN_LABELS } from '../../theme/derive'
import { decodeTheme, encodeTheme } from '../../theme/normalize'
import { applyTemplate, backgroundChoice, backgroundLabel, listBackgrounds, setBackground, templateBackground, type BackgroundChoice } from '../../theme/background'
import { getTemplate, listTemplates, templateVariant, themeFromTemplate, type Template } from '../../theme/templates'
import type { FontId, Theme, ThemeMode, ThemeTokens } from '../../theme/types'
import { cn } from '../../lib/cn'
// The built-in backgrounds register on import, so the picker always lists them.
import '../background/builtins'

export type StudioTab = 'templates' | 'colors' | 'background' | 'glass' | 'motion' | 'layout' | 'widgets' | 'share'

const BASE_KEYS: Array<Exclude<keyof ThemeTokens, 'chart' | (typeof DERIVED_KEYS)[number]>> = ['background', 'surfaceTint', 'text', 'accentPrimary', 'accentSecondary', 'accentTertiary', 'positive', 'negative', 'warning']

const tripletToHex = (t: string) => `#${t.split(',').map((n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, '0')).join('')}`
const hexToTriplet = (hex: string) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')
}

function TemplateCard({ template, active, onPick }: { template: Template; active: boolean; onPick: () => void }) {
  const { ground, accents, label } = templatePaint(template)
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      aria-label={`${template.name} ${template.mode}`}
      className={cn('press group relative flex h-20 cursor-pointer flex-col justify-between overflow-hidden rounded-[calc(var(--radius)*0.6)] p-2 text-left ring-offset-2 ring-offset-[var(--bg)]', active ? 'ring-2 ring-[var(--focus-ring)]' : 'ring-1 ring-[var(--border)] hover:ring-[var(--text-muted)]')}
      style={{ background: ground, color: label }}
    >
      <span aria-hidden className="absolute -top-4 -right-4 h-14 w-14 rounded-full blur-xl" style={{ background: accents[0], opacity: 0.6 }} />
      <span aria-hidden className="absolute -bottom-5 left-4 h-12 w-12 rounded-full blur-xl" style={{ background: accents[1], opacity: template.mode === 'light' ? 0.25 : 0.5 }} />
      <span className="relative flex gap-1">
        {accents.map((c) => <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />)}
      </span>
      <span className="relative text-[11px] font-semibold capitalize">{template.mode}</span>
      {active && <Check className="absolute top-2 right-2 h-3.5 w-3.5" />}
    </button>
  )
}

export function TemplatePicker({ onPicked }: { onPicked?: () => void }) {
  const { theme, setTheme } = useTheme()
  const templates = listTemplates()
  const pick = (t: Template) => {
    // Takes the template's colors, glass and fonts; keeps motion, density and a picked background.
    setTheme((prev) => applyTemplate(prev, t))
    onPicked?.()
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      {templates.map((t) => {
        const pair = (['dark', 'light'] as ThemeMode[]).map((m) => templateVariant(t.id, m)!)
        return (
          <li key={t.id}>
            <p className="mb-1 text-xs font-medium">{t.name}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {pair.map((v) => <TemplateCard key={v.mode} template={v} active={theme.templateId === t.id && theme.mode === v.mode} onPick={() => pick(v)} />)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const hex = value.startsWith('#') ? value : '#000000'
  return (
    <span className="flex items-center gap-1.5">
      <input type="color" aria-label={`${label} picker`} value={hex.length === 7 ? hex : '#000000'} onChange={(e) => onChange(e.target.value)} className="h-9 w-9 cursor-pointer rounded-md border border-border bg-transparent p-0.5" />
      <input
        aria-label={`${label} hex`}
        value={draft ?? hex}
        onChange={(e) => {
          setDraft(e.target.value)
          if (isHex(e.target.value)) onChange(e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`)
        }}
        onBlur={() => setDraft(null)}
        className="num h-9 w-[5.5rem] rounded-md border border-border bg-[rgba(var(--bg-rgb),0.5)] px-2 text-xs uppercase"
      />
    </span>
  )
}

function ContrastBanner({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const report = checkContrast(theme)
  if (report.ok) return <p className="flex items-center gap-1.5 text-xs text-positive"><Check className="h-3.5 w-3.5" />Text contrast {report.body.toFixed(1)}:1 on glass</p>
  return (
    <div role="status" className="space-y-1.5 rounded-[calc(var(--radius)*0.5)] border border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] p-2.5">
      {report.warnings.map((w) => (
        <div key={w.token} className="flex items-center gap-2 text-xs">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />
          <span className="flex-1">{TOKEN_LABELS[w.token]} is {w.ratio.toFixed(1)}:1 on glass; aim for {w.min}:1{w.token === 'textMuted' ? ' (large text)' : ''}.</span>
          <button
            className="btn-quiet press h-8 px-2.5 text-xs"
            onClick={() => {
              const surface = glassSurface(theme)
              const fixed = nudgeForContrast(theme.tokens[w.token], surface, w.token === 'textMuted' ? LARGE_MIN : BODY_MIN)
              setTheme({ ...theme, tokens: { ...theme.tokens, [w.token]: fixed }, unlinked: w.token === 'textMuted' ? [...new Set([...theme.unlinked, 'textMuted' as const])] : theme.unlinked })
            }}
          >
            Fix
          </button>
        </div>
      ))}
    </div>
  )
}

function Colors() {
  const { theme, setTheme } = useTheme()
  const set = (key: keyof ThemeTokens, value: string) => setTheme({ ...theme, tokens: { ...theme.tokens, [key]: value } })
  const toggleLink = (key: keyof ThemeTokens) =>
    setTheme({ ...theme, unlinked: theme.unlinked.includes(key) ? theme.unlinked.filter((k) => k !== key) : [...theme.unlinked, key] })

  return (
    <div className="space-y-5">
      <ContrastBanner theme={theme} setTheme={setTheme} />
      <Section title="Base colors" description="Each color lists what relies on it.">
        <ul className="divide-y divide-border">
          {BASE_KEYS.map((key) => (
            <li key={key} className="py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[13px]">
                  <span className="h-4 w-4 rounded-full border border-border" style={{ background: key === 'surfaceTint' ? `rgb(${theme.tokens.surfaceTint})` : theme.tokens[key] }} />
                  {TOKEN_LABELS[key]}
                </span>
                {key === 'surfaceTint' ? (
                  <ColorInput label={TOKEN_LABELS[key]} value={tripletToHex(theme.tokens.surfaceTint)} onChange={(hex) => set('surfaceTint', hexToTriplet(hex))} />
                ) : (
                  <ColorInput label={TOKEN_LABELS[key]} value={theme.tokens[key]} onChange={(hex) => set(key, hex)} />
                )}
              </div>
              {TOKEN_DEPENDENTS[key] && (
                <ul aria-label={`Uses ${TOKEN_LABELS[key]}`} className="mt-1.5 flex flex-wrap gap-1">
                  {TOKEN_DEPENDENTS[key]!.map((d) => <li key={d} className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted">{d}</li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Derived colors" description="Computed from a base color. Unlink to set your own.">
        <ul className="divide-y divide-border">
          {DERIVED_KEYS.map((key) => {
            const linked = !theme.unlinked.includes(key)
            const value = theme.tokens[key]
            const swatch = key === 'gradientPrimary' ? value : value
            return (
              <li key={key} className="flex min-h-12 items-center justify-between gap-3 py-1.5">
                <span className="flex min-w-0 items-center gap-2 text-[13px]">
                  <span className="h-4 w-4 shrink-0 rounded-full border border-border" style={{ background: swatch }} />
                  <span className="min-w-0">
                    <span className="block">{TOKEN_LABELS[key]}</span>
                    <span className="block text-[11px] text-muted">{linked ? `Linked to ${TOKEN_LABELS[DERIVED_FROM[key]]}` : 'Your own value'}</span>
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  {!linked && key !== 'gradientPrimary' && value.startsWith('#') && <ColorInput label={TOKEN_LABELS[key]} value={value} onChange={(hex) => set(key, hex)} />}
                  {!linked && key !== 'gradientPrimary' && !value.startsWith('#') && <ColorInput label={TOKEN_LABELS[key]} value="#888888" onChange={(hex) => set(key, hex)} />}
                  <button onClick={() => toggleLink(key)} className="btn-quiet press h-9 px-2.5 text-xs" aria-label={linked ? `Unlink ${TOKEN_LABELS[key]}` : `Relink ${TOKEN_LABELS[key]}`}>
                    {linked ? <><Link2Off className="h-3.5 w-3.5" />Unlink</> : <><Link2 className="h-3.5 w-3.5" />Relink</>}
                  </button>
                </span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section
        title="Chart palette"
        description={theme.unlinked.includes('chart') ? 'Your own colors.' : 'From the accents, spaced by lightness so series stay apart.'}
        action={<button onClick={() => toggleLink('chart')} className="btn-quiet press h-9 px-2.5 text-xs">{theme.unlinked.includes('chart') ? <><Link2 className="h-3.5 w-3.5" />Relink</> : <><Link2Off className="h-3.5 w-3.5" />Unlink</>}</button>}
      >
        <div className="grid grid-cols-6 gap-2">
          {theme.tokens.chart.map((c, i) => (
            <label key={i} className="flex flex-col items-center gap-1">
              <input
                type="color"
                aria-label={`Chart color ${i + 1}`}
                value={c}
                disabled={!theme.unlinked.includes('chart')}
                onChange={(e) => {
                  const chart = [...theme.tokens.chart] as ThemeTokens['chart']
                  chart[i] = e.target.value
                  setTheme({ ...theme, tokens: { ...theme.tokens, chart } })
                }}
                className="h-10 w-full cursor-pointer rounded-md border border-border bg-transparent p-0.5 disabled:cursor-default"
              />
              <span className="num text-[10px] text-muted">{i + 1}</span>
            </label>
          ))}
        </div>
      </Section>
    </div>
  )
}

function Glass() {
  const { theme, setTheme } = useTheme()
  const g = theme.glass
  const set = (patch: Partial<Theme['glass']>) => setTheme({ ...theme, glass: { ...g, ...patch } })
  const chromium = supportsRefraction()
  return (
    <div className="space-y-1">
      <ContrastBanner theme={theme} setTheme={setTheme} />
      <Slider label="Opacity" value={g.opacity} min={0} max={0.9} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(opacity) => set({ opacity })} />
      <Slider label="Frost (blur)" value={g.blur} min={0} max={48} format={(v) => `${v}px`} onChange={(blur) => set({ blur })} />
      <Slider label="Saturation" value={g.saturate} min={100} max={240} step={5} format={(v) => `${v}%`} onChange={(saturate) => set({ saturate })} />
      <Slider label="Border strength" value={g.borderStrength} min={0} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(borderStrength) => set({ borderStrength })} />
      <Row label="Specular highlight" hint="A thin light along the top edge"><Switch label="Specular highlight" checked={g.specular} onChange={(specular) => set({ specular })} /></Row>
      <Row label="Refraction" hint={chromium ? 'Chromium only. Bends the background through the glass.' : 'Chromium only; this browser shows the plain blur.'}>
        <Switch label="Refraction" checked={g.refraction === 'auto'} onChange={(on) => set({ refraction: on ? 'auto' : 'off' })} />
      </Row>
    </div>
  )
}

const ICONS: Record<string, typeof Square> = { template: Wand2, static: Square, blobs: Droplets, glyph: Type, 'mesh-shader': Waves }

// Any background on any template. A pick sticks across template switches until "Template default".
function Background() {
  const { theme, setTheme, reducedMotion } = useTheme()
  const choice = backgroundChoice(theme)
  const templateName = getTemplate(theme.templateId)?.name ?? 'Custom'
  const shipped = backgroundLabel(templateBackground(theme.templateId))
  // Every registered background (built-ins and the project's own), after "Template default".
  const options: Array<{ value: BackgroundChoice; label: string; hint: string }> = [{ value: 'template', label: backgroundLabel('template'), hint: '' }, ...listBackgrounds().map((b) => ({ value: b.id, label: b.label, hint: b.hint ?? '' }))]
  const still = theme.motion.preset === 'off' || (reducedMotion && !theme.motion.overrideReducedMotion)
  return (
    <div className="space-y-4">
      <Section title="Background" description="Works with every template. Your pick stays when you switch templates.">
        <div role="radiogroup" aria-label="Background" className="grid gap-2 sm:grid-cols-2">
          {options.map(({ value, label, hint }) => {
            const Icon = ICONS[value] ?? Image
            const active = choice === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme((prev) => setBackground(prev, value))}
                className={cn('press flex min-h-14 cursor-pointer items-center gap-3 rounded-[calc(var(--radius)*0.5)] border px-3 py-2 text-left', value === 'template' && 'sm:col-span-2', active ? 'border-[var(--focus-ring)] bg-[rgba(var(--accent-1-rgb),0.12)]' : 'border-border hover:bg-surface-2')}
              >
                <Icon className="h-4 w-4 shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{label}</span>
                  <span className="block text-xs text-muted">{value === 'template' ? `Follows the template: ${shipped} for ${templateName}` : hint}</span>
                </span>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            )
          })}
        </div>
      </Section>
      <Row label="Cursor follow" hint="Blobs drift and the glyph field leaves a trail under the pointer">
        <Switch label="Cursor follow" checked={theme.motion.cursorFollow} onChange={(cursorFollow) => setTheme((prev) => ({ ...prev, motion: { ...prev.motion, cursorFollow } }))} />
      </Row>
      {still && <p className="text-xs text-muted">Motion is off, so the background holds still. Change it under Motion.</p>}
    </div>
  )
}

function Motion() {
  const { theme, setTheme, reducedMotion } = useTheme()
  const m = theme.motion
  const set = (patch: Partial<Theme['motion']>) => setTheme({ ...theme, motion: { ...m, ...patch } })
  return (
    <div className="space-y-3">
      <Segmented label="Motion" value={m.preset} onChange={(preset) => set({ preset, overrideReducedMotion: reducedMotion ? preset !== 'off' : m.overrideReducedMotion })} options={[{ value: 'springy', label: 'Springy' }, { value: 'calm', label: 'Calm' }, { value: 'off', label: 'Off' }]} />
      {reducedMotion && <p className="text-xs text-muted">Your device asks for reduced motion, so motion stays off unless you pick Springy or Calm here.</p>}
      <Row label="Hover lift" hint="Cards rise and glow under the pointer"><Switch label="Hover lift" checked={m.hoverLift} onChange={(hoverLift) => set({ hoverLift })} /></Row>
      <Row label="Cursor follow" hint="A soft light tracks the pointer; the background drifts"><Switch label="Cursor follow" checked={m.cursorFollow} onChange={(cursorFollow) => set({ cursorFollow })} /></Row>
      <p className="text-xs text-muted">Pick the background itself in the Background tab.</p>
    </div>
  )
}

function Layout() {
  const { theme, setTheme } = useTheme()
  const l = theme.layout
  const set = (patch: Partial<Theme['layout']>) => setTheme({ ...theme, layout: { ...l, ...patch } })
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-[13px]">Density</p>
        <Segmented label="Density" value={l.density} onChange={(density) => set({ density })} options={[{ value: 'compact', label: 'Compact' }, { value: 'cozy', label: 'Cozy' }]} />
      </div>
      <Slider label="Corner radius" value={l.radius} min={8} max={28} format={(v) => `${v}px`} onChange={(radius) => set({ radius })} />
      <div>
        <p className="mb-1.5 text-[13px]">Font</p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(FONT_LABELS) as FontId[]).map((f) => (
            <button key={f} onClick={() => set({ font: f })} aria-pressed={l.font === f} className={cn('press h-12 cursor-pointer rounded-[calc(var(--radius)*0.5)] border text-[13px]', l.font === f ? 'border-[var(--focus-ring)] bg-[rgba(var(--accent-1-rgb),0.12)]' : 'border-border hover:bg-surface-2')} style={{ fontFamily: `var(--font-${f === 'geist' ? 'geist-sans' : f})` }}>
              {FONT_LABELS[f]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-[13px]">Numbers</p>
        <Segmented label="Number font" value={l.numberFont} onChange={(numberFont) => set({ numberFont })} options={[{ value: 'same', label: 'Same' }, { value: 'mono', label: <span className="font-mono">Mono 123</span> }, { value: 'display', label: <span style={{ fontFamily: 'var(--font-space-grotesk)' }}>Display 123</span> }]} />
      </div>
    </div>
  )
}

function Share() {
  const { theme, setTheme } = useTheme()
  const code = useMemo(() => encodeTheme(theme), [theme])
  const [copied, setCopied] = useState(false)
  // Some browsers block the clipboard; then the line itself is shown to copy by hand.
  const [blocked, setBlocked] = useState(false)
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="space-y-4">
      <Section title="Copy this look" description="Puts your colors, background, glass and type into one line of text. Save it, or send it to someone.">
        <div className="flex gap-2">
          <button className="btn press" onClick={async () => {
            try {
              await navigator.clipboard.writeText(code)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            } catch {
              setBlocked(true)
            }
          }}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? 'Copied, ready to paste' : 'Copy look'}
          </button>
          {blocked && <input readOnly value={code} aria-label="Your look as text" onFocus={(e) => e.currentTarget.select()} className="num h-9 min-w-0 flex-1 rounded-md border border-border bg-[rgba(var(--bg-rgb),0.5)] px-2 text-xs" />}
        </div>
      </Section>
      <Section title="Use a copied look" description="Paste that line here, on any device or app that uses this kit, and it takes on the look.">
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault()
          const t = decodeTheme(input)
          if (!t) return setError("That isn't a copied look. Use Copy look first, then paste the whole line.")
          setError(null)
          setTheme(t)
          setInput('')
        }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Paste a copied look" placeholder="Paste it here" className="h-9 min-w-0 flex-1 rounded-md border border-border bg-[rgba(var(--bg-rgb),0.5)] px-2 text-xs" />
          <button className="btn-quiet press" disabled={!input.trim()}><Upload className="h-3.5 w-3.5" />Use it</button>
        </form>
        {error && <p role="alert" className="text-xs text-negative">{error}</p>}
      </Section>
      <Section title="Start over" description={theme.templateId ? `Back to ${getTemplate(theme.templateId)?.name} ${theme.mode}, as shipped.` : 'Back to Aurora.'}>
        <button className="btn-quiet press" onClick={() => {
          const v = (theme.templateId && templateVariant(theme.templateId, theme.mode)) || listTemplates()[0]
          setTheme(themeFromTemplate(v))
        }}><RotateCcw className="h-3.5 w-3.5" />Undo my changes</button>
      </Section>
    </div>
  )
}

const ALL_TABS: Array<{ id: StudioTab; label: string }> = [
  { id: 'templates', label: 'Templates' },
  { id: 'colors', label: 'Colors' },
  { id: 'background', label: 'Background' },
  { id: 'glass', label: 'Glass' },
  { id: 'motion', label: 'Motion' },
  { id: 'layout', label: 'Layout' },
  { id: 'widgets', label: 'Widgets' },
  { id: 'share', label: 'Share' },
]

// Controls on the left, a live preview of real widgets on sample data on the right.
// The theme applies to the whole app as you change it; nothing here is a mock.
// `tabs` limits which tabs show (default: all eight).
// Tabs follow WAI-ARIA with automatic activation: arrows move and select, Home/End jump. On a phone
// the list is a horizontally scrolling segmented control; the selected tab scrolls into view.
export default function ThemeStudio({ preview, widgets, initialTab = 'templates', tabs }: { preview: React.ReactNode; widgets?: React.ReactNode; initialTab?: StudioTab; tabs?: StudioTab[] }) {
  const TABS = tabs ? ALL_TABS.filter((t) => tabs.includes(t.id)) : ALL_TABS
  const [tab, setTab] = useState<StudioTab>(initialTab)
  const idBase = useId()
  const refs = useRef<Partial<Record<StudioTab, HTMLButtonElement | null>>>({})
  const select = (id: StudioTab, focus = false) => {
    setTab(id)
    const el = refs.current[id]
    if (focus) el?.focus()
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab)
    const next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i - 1 + TABS.length) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1
    if (next < 0) return
    e.preventDefault()
    select(TABS[next].id, true)
  }
  // Colors and Widgets get a wider control column; they carry the most rows.
  const wide = tab === 'colors' || tab === 'widgets'
  return (
    <div className={cn('grid gap-[var(--gap)]', wide ? 'xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]' : 'xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]')}>
      <div className="glass min-w-0 p-[var(--pad)]">
        <div
          role="tablist"
          aria-label="Appearance"
          onKeyDown={onKeyDown}
          className="mb-4 flex snap-x gap-1 overflow-x-auto rounded-full bg-surface-2 p-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:rounded-[calc(var(--radius)*0.7)] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((t) => {
            const selected = tab === t.id
            return (
              <button
                key={t.id}
                ref={(el) => {
                  refs.current[t.id] = el
                }}
                id={`${idBase}-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${idBase}-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(t.id)}
                className={cn('press h-11 shrink-0 cursor-pointer snap-start rounded-full px-3.5 text-xs font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]', selected ? 'text-white shadow-sm' : 'text-muted hover:text-foreground')}
                style={selected ? { background: 'var(--gradient-primary)' } : undefined}
              >
                {t.label}
              </button>
            )
          })}
        </div>
        <div role="tabpanel" id={`${idBase}-panel-${tab}`} aria-labelledby={`${idBase}-tab-${tab}`} tabIndex={0} className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)]">
          {tab === 'templates' && <TemplatePicker />}
          {tab === 'colors' && <Colors />}
          {tab === 'background' && <Background />}
          {tab === 'glass' && <Glass />}
          {tab === 'motion' && <Motion />}
          {tab === 'layout' && <Layout />}
          {tab === 'widgets' && (widgets ?? <p className="text-xs text-muted">Pass a `widgets` element to put widget defaults here.</p>)}
          {tab === 'share' && <Share />}
        </div>
      </div>
      <div className="min-w-0 xl:sticky xl:top-16 xl:self-start">
        <p className="glass mb-[var(--gap)] px-[var(--pad)] py-2 text-[13px] font-medium">Live preview <span className="font-normal text-muted">on sample data</span></p>
        {preview}
      </div>
    </div>
  )
}

export { Colors as StudioColors, Background as StudioBackground, Glass as StudioGlass, Motion as StudioMotion, Layout as StudioLayout, Share as StudioShare }
