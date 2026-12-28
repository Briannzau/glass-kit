// Pieces the example widgets share: the factory options and a number formatter.
import type { Cols, Rows } from '../layout'
import type { VariantDef, WidgetDefinition } from '../registry'

// Every example is a factory: give it an id, a title and where the data comes from,
// and it returns a WidgetDefinition you register. Same widget, any data source.
export interface ExampleOptions<D> {
  id: string
  title: string
  description?: string
  category?: string
  memberSafe?: boolean
  defaultVariant?: string
  defaultSize?: { cols: Cols; rows: Rows }
  // Exactly one of these: a hook (live data, return undefined while loading) or a value.
  useData?: () => D | undefined
  data?: D
  href?: string
}

export function define<D>(opts: ExampleOptions<D>, base: { variants: VariantDef[]; defaultSize: { cols: Cols; rows: Rows }; description: string; category: string }, Component: WidgetDefinition<D>['Component'], Skeleton?: WidgetDefinition<D>['Skeleton']): WidgetDefinition<D> {
  return {
    id: opts.id,
    title: opts.title,
    description: opts.description ?? base.description,
    category: opts.category ?? base.category,
    memberSafe: opts.memberSafe,
    variants: base.variants,
    defaultVariant: opts.defaultVariant ?? base.variants[0].id,
    defaultSize: opts.defaultSize ?? base.defaultSize,
    useData: opts.useData,
    data: opts.data,
    Component,
    Skeleton,
  }
}

export const formatter = (format: Intl.NumberFormatOptions = { maximumFractionDigits: 0 }) => {
  const f = new Intl.NumberFormat('en-US', format)
  return (n: number) => f.format(n)
}

export const TONE_TEXT = { positive: 'text-positive', negative: 'text-negative', warning: 'text-warning', neutral: 'text-muted' } as const
export type Tone = keyof typeof TONE_TEXT

// Here, not beside the globe, so projects without the globe still build.
export interface GlobePlace {
  label: string
  lat: number
  lon: number
  value: number
}

export interface GlobeData {
  places: GlobePlace[]
  // The point the globe faces first; arcs start here.
  home?: { label: string; lat: number; lon: number }
  // What the values are: "Visitors by city".
  label: string
  format?: Intl.NumberFormatOptions
}
