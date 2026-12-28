'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { localStorageAdapter, type PersistFn, type StorageAdapter } from '../../persist'
import { themeAttrs, themeToVars, THEME_STORAGE_KEY } from '../../theme/css'
import { resolveTokens } from '../../theme/derive'
import { normalizeTheme } from '../../theme/normalize'
import { defaultTheme as shippedTheme, templateVariant, themeFromTemplate } from '../../theme/templates'
import type { Theme, ThemeMode } from '../../theme/types'
import type { WidgetPrefs } from '../../widgets/layout'

interface ThemeApi {
  theme: Theme
  reducedMotion: boolean
  // Replaces the theme. Derived tokens are recomputed unless unlinked.
  setTheme: (next: Theme | ((prev: Theme) => Theme)) => void
  // Switches to the other mode of the current template (or flips a custom theme's ground and ink).
  setMode: (mode: ThemeMode) => void
  // A theme loaded from your server after mount; wins over the local cache.
  adopt: (saved: unknown) => void
  // Called by WidgetGrid when the layout changes, so `persist` gets theme and widgets together.
  saveWidgets: (prefs: WidgetPrefs) => void
  storage: StorageAdapter | null
}

const Ctx = createContext<ThemeApi | null>(null)

export function useTheme() {
  const api = useContext(Ctx)
  if (!api) throw new Error('useTheme outside ThemeProvider')
  return api
}

// Writes the theme onto an element (default <html>) as CSS variables and data attributes.
export function applyTheme(theme: Theme, reducedMotion: boolean, el: HTMLElement = document.documentElement) {
  for (const [k, v] of Object.entries(themeToVars(theme, reducedMotion))) el.style.setProperty(k, v)
  for (const [k, v] of Object.entries(themeAttrs(theme, reducedMotion))) el.setAttribute(k, v)
  if (el === document.documentElement) el.style.colorScheme = theme.mode
}

export interface ThemeProviderProps {
  children: React.ReactNode
  // What people see before they pick anything. Pass the same theme to glassBootScript and glassHtmlAttrs.
  defaultTheme?: Theme
  // A theme you already have (from your server). Normalized; wins over the local cache.
  initialTheme?: unknown
  // Saves prefs anywhere else, debounced. See persist.ts.
  persist?: PersistFn
  // Local cache. Defaults to localStorage; null turns it off.
  storage?: StorageAdapter | null
  storageKey?: string
}

export default function ThemeProvider({ children, defaultTheme, initialTheme, persist, storage = localStorageAdapter, storageKey = THEME_STORAGE_KEY }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => (initialTheme ? normalizeTheme(initialTheme) : (defaultTheme ?? shippedTheme())))
  const [reducedMotion, setReducedMotion] = useState(false)
  // Nothing is painted from React until the cached or given theme is in state; the boot script covers until then.
  const [ready, setReady] = useState(false)
  const fromServer = useRef(!!initialTheme)
  // Changes asked for before the cached theme is in (a theme in the URL, say) wait and go on top of it.
  const waiting = useRef<Array<(prev: Theme) => Theme> | null>([])
  const persistRef = useRef(persist)
  useEffect(() => {
    persistRef.current = persist
  }, [persist])
  const latest = useRef<{ theme: Theme | null; widgets: WidgetPrefs | null }>({ theme: null, widgets: null })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const schedule = useCallback(() => {
    if (!persistRef.current) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      try {
        void Promise.resolve(persistRef.current?.(latest.current.theme, latest.current.widgets)).catch(() => {})
      } catch {}
    }, 600)
  }, [])

  useEffect(() => {
    const cached = fromServer.current ? null : (storage?.read(storageKey) as { theme?: unknown } | null)
    const queued = waiting.current
    waiting.current = null
    if (queued) setThemeState((prev) => queued.reduce((t, change) => change(t), cached?.theme ? normalizeTheme(cached.theme) : prev))
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    setReady(true)
    return () => {
      mq.removeEventListener('change', onChange)
      if (timer.current) clearTimeout(timer.current)
    }
    // Mount only: storage and key are fixed for the provider's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!ready) return
    applyTheme(theme, reducedMotion)
    // The boot script reads vars and attrs from here on the next load.
    storage?.write(storageKey, { theme, vars: themeToVars(theme, false), attrs: themeAttrs(theme, false), overrideReducedMotion: !!theme.motion.overrideReducedMotion })
  }, [theme, reducedMotion, ready, storage, storageKey])

  const setTheme = useCallback<ThemeApi['setTheme']>(
    (next) => {
      const change = (prev: Theme) => {
        const raw = typeof next === 'function' ? next(prev) : next
        const resolved = { ...raw, tokens: resolveTokens(raw.tokens, raw.mode, raw.unlinked) }
        latest.current.theme = resolved
        schedule()
        return resolved
      }
      if (waiting.current) waiting.current.push(change)
      else setThemeState(change)
    },
    [schedule]
  )

  const setMode = useCallback<ThemeApi['setMode']>(
    (mode) =>
      setTheme((prev) => {
        if (prev.mode === mode) return prev
        const variant = prev.templateId ? templateVariant(prev.templateId, mode) : null
        if (variant) {
          // Keep the user's glass, motion and layout choices; take the paired colors.
          const fresh = themeFromTemplate(variant)
          return { ...prev, id: fresh.id, mode, tokens: fresh.tokens, unlinked: [], glass: { ...prev.glass, opacity: fresh.glass.opacity } }
        }
        return { ...prev, mode, tokens: { ...prev.tokens, background: prev.tokens.text, text: prev.tokens.background } }
      }),
    [setTheme]
  )

  const adopt = useCallback<ThemeApi['adopt']>((saved) => {
    fromServer.current = true
    setThemeState(normalizeTheme(saved))
  }, [])

  const saveWidgets = useCallback<ThemeApi['saveWidgets']>(
    (prefs) => {
      latest.current.widgets = prefs
      schedule()
    },
    [schedule]
  )

  const api = useMemo(() => ({ theme, reducedMotion, setTheme, setMode, adopt, saveWidgets, storage }), [theme, reducedMotion, setTheme, setMode, adopt, saveWidgets, storage])
  const off = theme.motion.preset === 'off' || (reducedMotion && !theme.motion.overrideReducedMotion)
  return (
    <Ctx.Provider value={api}>
      <MotionConfig reducedMotion={off ? 'always' : 'never'}>{children}</MotionConfig>
    </Ctx.Provider>
  )
}

// True when the theme (or the OS, unless overridden) says no motion.
export function useMotionOff() {
  const { theme, reducedMotion } = useTheme()
  return theme.motion.preset === 'off' || (reducedMotion && !theme.motion.overrideReducedMotion)
}

// Entrance transition for charts and fills: instant when motion is off.
export function useEnter(delay = 0) {
  const off = useMotionOff()
  const { theme } = useTheme()
  if (off) return { duration: 0 }
  return theme.motion.preset === 'calm' ? { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const, delay } : { duration: 1.1, ease: [0.34, 1.2, 0.64, 1] as const, delay }
}

// Renders children in another theme without touching the page: the theme's variables and
// attributes go on a wrapper div, and useTheme() below it returns this theme. For galleries,
// previews and side-by-side comparisons. Read-only: setTheme inside a scope does nothing.
export function ThemeScope({ theme, children, className, style }: { theme: Theme; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const parent = useTheme()
  const api = useMemo<ThemeApi>(() => ({ ...parent, theme, setTheme: () => {}, setMode: () => {}, adopt: () => {}, saveWidgets: () => {} }), [parent, theme])
  const vars = themeToVars(theme, parent.reducedMotion) as React.CSSProperties
  return (
    <Ctx.Provider value={api}>
      <div {...themeAttrs(theme, parent.reducedMotion)} className={className} style={{ ...vars, colorScheme: theme.mode, background: 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font-body)', ...style }}>
        {children}
      </div>
    </Ctx.Provider>
  )
}
