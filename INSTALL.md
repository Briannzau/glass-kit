# Install Glass Kit (for agents)

One command, run in a Next (App Router) or Vite app with React 19:

```bash
npx github:Briannzau/glass-kit init
```

It copies the kit to `src/glass`, installs the packages, adds the CSS import, the no-flash script and the providers, and leaves an example page to copy from (`/glass-example` in Next, `src/GlassExample.tsx` in Vite). Starter styles are backed up next to the original. A layout it doesn't recognize is left alone, and it tells you what to add.

| Command | What it does |
|---|---|
| `init [project]` | The whole kit, wired in |
| `add backgrounds [project]` | Only the 3D backgrounds. Needs nothing but React |
| `update [project]` | Newer kit files. Files you edited stay as they are; if the kit changed them too, its version lands beside yours ending in `.new` |

Options: `--dest <folder>`, `--with-globe`, `--with-mesh`, `--no-install`, `--no-wire`, `--force`. From a checkout, run `node bin/glass-kit.mjs` with the same words.

Then read [`DESIGN.md`](DESIGN.md) before building screens. The kit uses relative imports only, so it works at any path. The rest of this page is what `init` does, for doing it by hand; the snippets assume `src/glass` and the `@/*` → `src/*` alias.

## Peer dependencies

| Package | Version | Required | Used by | Without it |
|---|---|---|---|---|
| `react`, `react-dom` | 19 | yes | everything | — |
| `tailwindcss` | 4 | yes | every class, `@theme` tokens in `glass.css` | No styles. (The spec in DESIGN.md still applies; port `glass.css` by hand.) |
| `motion` | ≥ 12 (tested 14.x) | yes | ThemeProvider (`MotionConfig`), charts, Switch, Spotlight, blobs, glyph, logo | Build fails. |
| `@number-flow/react` | 0.6 | yes | `Num` (KPI values) | Build fails; replace `Num` with plain `Intl.NumberFormat` text. |
| `@radix-ui/react-dialog`, `-dropdown-menu`, `-tabs`, `-tooltip` | 1.x / 2.x | yes | "…" menu, Add tile sheet, `Sheet`, `Tabs`, `Tooltip`, `DropdownMenu` | Build fails for those files. Kept for keyboard and focus handling. |
| `next` | 15 / 16 | optional | nothing in `kit/` imports Next | Works in Vite; use the Vite snippet. |
| `cobe` | 2.x | optional | `widgets/examples/globe/` only | Left out unless you pass `--with-globe`. Nothing else imports it. |
| `@paper-design/shaders-react` | **0.0.80 exact** (breaks between patches) | optional | `components/background/mesh.tsx` + `MeshBackground.tsx` | Left out unless you pass `--with-mesh`: the Mesh background just isn't offered. |

```bash
npm i motion @number-flow/react @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-tabs @radix-ui/react-tooltip
```

```bash
npm i cobe @paper-design/shaders-react@0.0.80 --save-exact
```

Tailwind v4 must already be set up (`@tailwindcss/postcss` for Next, `@tailwindcss/vite` for Vite).

## Next.js (App Router)

`src/app/globals.css`:

```css
@import "tailwindcss";
@import "../glass/styles/glass.css";
```

Replace the starter rules create-next-app puts in `globals.css` (`:root` colors, `@theme inline`, `body`): the kit defines those. `glass.css` declares `@source ".."`, so Tailwind scans the kit even if `src/glass` is gitignored.

Tiles can be any size from 2 to 12 columns and half a row to 8 rows tall. Space left over goes to their neighbors, so the page never shows a gap.

`src/app/layout.tsx`:

```tsx
import { Geist, Geist_Mono, Inter, Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google'
import { glassBootScript, glassHtmlAttrs } from '@/glass/boot'
import Providers from './providers'
import './globals.css'

// The theme fonts are CSS variables. Load the ones you use; missing ones fall back to the system font.
const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' })
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' })

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable} ${inter.variable} ${jakarta.variable} ${grotesk.variable}`} {...glassHtmlAttrs()}>
      <head>
        {/* Paints the saved theme before hydration: no flash. */}
        <script dangerouslySetInnerHTML={{ __html: glassBootScript() }} />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

`src/app/providers.tsx`:

```tsx
'use client'

import Backdrop from '@/glass/components/background/Backdrop'
import Refraction from '@/glass/components/theme/Refraction'
import ThemeProvider from '@/glass/components/theme/ThemeProvider'
import './widgets' // registers this app's widgets (below)

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider /* persist={(theme, widgets) => fetch('/api/prefs', { method: 'POST', body: JSON.stringify({ theme, widgets }) })} */>
      <Refraction />
      <Backdrop />
      <div className="relative z-10 min-h-dvh">{children}</div>
    </ThemeProvider>
  )
}
```

`src/app/widgets.ts` (register once, at startup):

```tsx
import { registerWidget } from '@/glass/widgets/registry'
import { kpiWidget } from '@/glass/widgets/examples/Kpi'
import { chartWidget } from '@/glass/widgets/examples/Chart'
import { useOrders } from '@/lib/orders' // your data hook: returns undefined while loading

registerWidget(kpiWidget({ id: 'orders-today', title: 'Orders today', useData: () => {
  const o = useOrders()
  return o && { label: 'Orders today', value: o.count, detail: `${o.delta >= 0 ? '+' : ''}${o.delta}% vs yesterday`, tone: o.delta >= 0 ? 'positive' : 'negative', series: o.hourly }
} }))
registerWidget(chartWidget({ id: 'orders-chart', title: 'Orders', useData: () => {
  const o = useOrders()
  return o && { label: 'Orders, last 30 days', points: o.daily.map((d) => ({ date: d.day, value: d.count })), range: '30D' }
} }))
```

A page:

```tsx
'use client'

import WidgetGrid from '@/glass/widgets/WidgetGrid'
import { instance } from '@/glass/widgets/layout'

const DEFAULT = [instance('orders-today', 'orders-today', 'card-sparkline', 4, 1), instance('orders-chart', 'orders-chart', 'line', 8, 2)]

export default function Home() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-6">
      <WidgetGrid defaultLayout={DEFAULT} label="Overview" />
    </main>
  )
}
```

A one-off panel without the grid:

```tsx
import WidgetCard from '@/glass/widgets/WidgetCard'
import Num from '@/glass/components/motion/Num'

<WidgetCard title="Balance">
  <Num value={1234} format={{ style: 'currency', currency: 'USD' }} className="num text-2xl font-semibold" />
</WidgetCard>
```

Settings > Appearance page: `<Appearance preview={<StudioPreview />} />` from `@/glass/components/theme/Appearance` and `StudioPreview`. Link straight to a section with a hash, like `/appearance#background`. Optional background: `import "@/glass/components/background/mesh"` (needs `@paper-design/shaders-react`).

## Vite + React

```bash
npm i -D tailwindcss @tailwindcss/vite
```

`vite.config.ts`: add `tailwindcss()` from `@tailwindcss/vite` to `plugins`, and alias `@` to `./src` if you want the same imports.

`src/index.css`:

```css
@import "tailwindcss";
@import "./glass/styles/glass.css";
```

`index.html` has no server render, so paint the theme in a classic inline script before the bundle. Generate it once:

```bash
npx tsx -e "import { glassBootScript } from './src/glass/boot'; console.log(glassBootScript())" > public/glass-boot.js
```

```html
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <script src="/glass-boot.js"></script>
</head>
```

`src/main.tsx`:

```tsx
import { createRoot } from 'react-dom/client'
import Backdrop from './glass/components/background/Backdrop'
import ThemeProvider from './glass/components/theme/ThemeProvider'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <Backdrop />
    <div className="relative z-10 min-h-dvh"><App /></div>
  </ThemeProvider>
)
```

Fonts: add `@font-face` (or a Google Fonts `<link>`) and set `--font-geist-sans`, `--font-inter`, etc. on `:root`, or skip them and the system font is used.

## Your default look

Aurora with Flowing waves is what people see until they pick something else. To ship your own, make the theme once and use it in all three places:

```tsx
// src/app/theme.ts
import { setBackground } from '@/glass/theme/background'
import { templateVariant, themeFromTemplate } from '@/glass/theme/templates'

export const theme = setBackground(themeFromTemplate(templateVariant('ocean', 'dark')!), 'tide')
```

```tsx
<html suppressHydrationWarning {...glassHtmlAttrs(theme)}>
  <head><script dangerouslySetInnerHTML={{ __html: glassBootScript(theme) }} /></head>
...
<ThemeProvider defaultTheme={theme}>
```

Unlike `initialTheme`, `defaultTheme` steps aside once someone saves their own.

## Only the backgrounds

```tsx
import LiveBackground from './glass/components/background/scenes/LiveBackground'

<section style={{ position: 'relative', height: 480 }}>
  <LiveBackground scene="waves" colors={['#a3e635', '#facc15']} background="#050705" />
</section>
```

Scenes: `waves`, `silk`, `liquid`, `fluted`, `horizon`, `aurora`, `strands`, `spiral`, `tide`. Also takes `light`, `follow`, `still`, `speed`, `glow` and `grain`. It pauses off screen and holds still for people who ask for reduced motion.

## Saving prefs somewhere else

Prefs live in `localStorage` (`glass.theme.v1`, `glass.widgets.v1`) by default. To also save to your backend:

```tsx
<ThemeProvider persist={(theme, widgets) => savePrefs({ theme, widgets })} initialTheme={serverPrefs?.theme}>
  ...
  <WidgetGrid defaultLayout={DEFAULT} initial={serverPrefs?.widgets} />
```

`persist` is debounced (600ms) and gets the latest of both; either may be null. Server values win over the local cache and are validated (`normalizeTheme`, `normalizeWidgetPrefs`) on read. Pass `storage={null}` to turn the local cache off, or `memoryAdapter()` for tests.

## Your own backgrounds and templates

```tsx
import { registerBackground } from '@/glass/components/background/registry'
registerBackground('photo', ({ still }) => <img src="/bg.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />, { label: 'Photo', hint: 'Our office, dimmed' })

import { registerTemplate } from '@/glass/theme/templates'
registerTemplate({ id: 'acme', name: 'Acme', mode: 'light', background: '#fbfaf7', text: '#1d1a14', accentPrimary: '#d9480f', accentSecondary: '#1971c2', accentTertiary: '#2f9e44', positive: '#2b8a3e', negative: '#c92a2a', warning: '#e67700', glass: [0.6, 24], font: 'geist', numberFont: 'same', backdrop: 'photo' })
```

Both show up in Appearance.

## Check

`npm run build` passes, the page shows glass panels over the background, the theme survives a reload with no flash, and Edit layout drags, resizes and adds tiles.
