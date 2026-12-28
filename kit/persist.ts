// Where Glass Kit keeps prefs. localStorage is the default; pass `persist` to also save
// somewhere else (your API, a database, a file). Both are optional and fail soft.
import type { Theme } from './theme/types'
import type { WidgetPrefs } from './widgets/layout'

// Called (debounced) after the theme or the widget layout changes, with the latest of both.
// Either argument is null when that part hasn't been set in this session.
export type PersistFn = (theme: Theme | null, widgets: WidgetPrefs | null) => Promise<unknown> | void

export interface StorageAdapter {
  read(key: string): unknown
  write(key: string, value: unknown): void
}

export const localStorageAdapter: StorageAdapter = {
  read(key) {
    try {
      const raw = globalThis.localStorage?.getItem(key)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  write(key, value) {
    try {
      globalThis.localStorage?.setItem(key, JSON.stringify(value))
    } catch {}
  },
}

// Keeps nothing between page loads. Useful for tests, previews and server rendering.
export function memoryAdapter(seed: Record<string, unknown> = {}): StorageAdapter {
  const store = new Map(Object.entries(seed))
  return { read: (key) => store.get(key) ?? null, write: (key, value) => void store.set(key, value) }
}
