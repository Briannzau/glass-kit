'use client'

// Shared data for widgets. Fetch once at the page, hand it down, and let each widget's
// useData() pick its slice: useData: () => useWidgetData<MyData>()?.orders
import { createContext, useContext } from 'react'
import { widgets as defaultRegistry, type WidgetRegistry } from './registry'

const DataContext = createContext<unknown>(undefined)
const RegistryContext = createContext<WidgetRegistry>(defaultRegistry)

export function WidgetDataProvider<T>({ value, children }: { value: T; children: React.ReactNode }) {
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

// The nearest provider's value, or undefined (the grid shows skeletons until it arrives).
export function useWidgetData<T>(): T | undefined {
  return useContext(DataContext) as T | undefined
}

export function WidgetRegistryProvider({ registry, children }: { registry: WidgetRegistry; children: React.ReactNode }) {
  return <RegistryContext.Provider value={registry}>{children}</RegistryContext.Provider>
}

export const useWidgetRegistry = () => useContext(RegistryContext)
