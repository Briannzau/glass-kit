# DECISIONS

Newest on top. Date, decision, why, how to revisit.

## 2026-12-06: Viz layer (dashboard kit)

- **Third-party backgrounds are out** (2026-12-23). Four WebGL backgrounds and the old glyph field were under MIT + Commons Clause, which doesn't allow redistributing them. The glyph field is now our own canvas (`background/glyph.tsx`), and eight 3D scenes written from scratch (`background/scenes/`) take the place of the WebGL ones.
- **Scenes are light on film, not lit objects** (2026-12-23). The first set drew solid shapes in the middle of an empty screen, in three competing colors, and looked cheap. The good ones out there fill the frame, build from black through one hue to a white-hot core, and finish with bloom and grain. So the finish moved into one shared pass every scene gets, and Gems (objects by nature) was dropped; a saved `gems` falls back to Glow.
- **Backgrounds are picked on a big live stage** (2026-12-23). A page of swatches meant scrolling past everything to judge nothing. Now one background runs large, a single row of tiles sits under it, hovering tries one on, and its controls are beside it, all in one window. Appearance is split into short sections for the same reason. This runs one extra live background, never sixteen.
- **An installer in the repo, not a package of components** (2026-12-25). `npx github:… init` keeps the copy-in model (people own the code) and removes its two real costs: the wiring by hand, and updates that wiped edits. It records a hash per file, so `update` only replaces files nobody touched. Plain Node with no dependencies, because people read it before they run it.
- **Backgrounds work without the rest** (2026-12-25). Many people want one background, not a design system. `LiveBackground` imports only the scenes, so the installer can copy its import closure and nothing else.
- **The logo is two glass letters** (2026-12-25). The old rounded square with a color sweep could have been anyone's. The letters are drawn as thick lines with a lit rim, overlap like two panes, and take the theme's colors. Adopters pass their own two paths or an image.
- **Chart colors are solved, not listed** (2026-12-25). Fixed lightness steps left some neighbors a color-blind reader couldn't separate. A small search picks the nearest color that does, so custom themes get it too.
- **Example code is the running file** (2026-12-25). The Components page reads each example's source when the site is built, so the code people copy can't drift from what they see.
- **Light mode is white glass over deep color** (2026-12-28). A pale tinted page left white panels on near-white, and scenes printed as faint pastel. Glass needs something behind it, in light as much as in dark, so painted backgrounds start from the theme's hue at full strength and glow from there. The panels stay close to solid white, which keeps text crisp.
- **The example dashboard is everyday life, not a web product** (2026-12-24). Music, weather, a trip, sleep and lights show what a theme does to pictures and color; a row of traffic charts didn't. Pictures are drawn from the theme (`examples/everyday/art.tsx`), so there are no image files. The work-shaped report stays on `/dashboards`.
- **It lives here, as `kit/viz/`**, not in a second repo, so charts and theme change together.
- **No chart library.** Hand-rolled SVG measured in real pixels (`useSize`), like the core charts, so installs stay at zero new peers and every chart shares the theme tokens, motion and a11y rules. Revisit if people need maps or 10k-point series
- **Widgets are data contracts.** Factories take a data shape (MetricData, TrendData, BreakdownData, ProgressSetData, FunnelData, ScatterData); variants only change the drawing. Apps write small adapters from their records.
- **Series order 1, 2, 3, 6, 4, 5.** chart-4 and chart-5 sit near warning and positive, so they never appear in the first three series.
- **Reveal animates scaleX, not width.** Grid tiles measure after mount; a width animation stopped at the first measured width and left lines half drawn.
- **`fmt()` pins `minimumFractionDigits: 0`.** Node and Chrome format compact currency differently otherwise (`$408.0K` vs `$408K`), which broke hydration.

## 2026-11-15: Initial kit

- **Copy-in kit, not an npm package.** Projects copy `kit/` into `src/glass` and own it (shadcn-style). Simplest install for agents, no build step, easy to edit. Revisit if three or more projects need updates pushed to them.
- **Radix stays as a peer** (dialog, dropdown-menu, tabs, tooltip). The "…" menu, Add tile sheet, Sheet, Tabs and Tooltip need correct focus trapping and keyboard handling; Radix already does it. Documented in INSTALL.md.
- **Dropped peers:** `lucide-react` (icons inlined), `clsx` (`kit/lib/cn.ts`), `@dnd-kit/*` (grid reorder rewritten with pointer events plus keyboard: arrows on the grip, Move earlier/later in the menu).
- **Optional peers are opt-in imports.** The mesh background registers only when `components/background/mesh.tsx` is imported; the globe example lives in `widgets/examples/globe/` and isn't in `registerExamples`. A project without `cobe` or `@paper-design/shaders-react` builds as long as it doesn't import those files (the installer adds them with `--with-globe` and `--with-mesh`).
- **Background ids are open.** `normalizeTheme` keeps any id matching `[a-z0-9-]{1,32}`, so a theme saved with a project background survives a load before that background registers; unregistered ids render as static.
- **Generic widget data contract.** A widget declares `id, title, variants, defaultSize, memberSafe?` and `useData()` (undefined = loading) or `data`. Who sees what is `audience: 'full' | 'restricted'` + `memberSafe`.
- **Examples are factories** (`kpiWidget({ id, title, useData })`), so one widget type maps onto any data source. Sample data is a made-up web product's week (no money, names or emails), labeled "Sample data".
- **Chart draw-in uses a clip rect**, not `pathLength`: Chromium draws `pathLength` with a non-scaling stroke as broken dashes.
- **Storage keys** `glass.theme.v1`, `glass.widgets.v1`; SVG filter `#glass-refract`; window event `glass:pulse`; keyframes prefixed `glass-`.
- **Demo** is a Next 16 app in `demo/` that syncs the kit into `demo/src/glass` (gitignored) before dev/build/lint, so it exercises the real install path. It registers one extra background (Conic sweep) and one extra template (Ember) to prove the registries.

## 2026-12-06 One Appearance area, more looks in the kit

Templates and Theme Studio were two places for one job, and the Templates page rendered 16 live backgrounds (several WebGL) at once, which froze the tab. Appearance folds both into one settings area modeled on a familiar Settings > Appearance: Look (theme with a Light/Dark switch, background with strength, Panels presets, motion, text and shape), then Colors, Widgets and Share for people who want control. Every preview in it is a still swatch drawn from the theme's colors; the only live background is the page's own, and it changes as you click. New theme families and backgrounds keep stable ids so an app can move onto the kit without anyone losing a pick; hand-tuned light/dark pairs are a new optional `Template.pair`. Calendar gained Day and Week by the hour; Week falls back to Day under 520px because seven columns are unreadable on a phone. Drag now moves the tile with the pointer and slides the others (motion layout animation), as on a phone home screen. Add tile can list tiles generated from a table description (`suggestTiles`, `tilesFromData`) so a new app gets a useful catalog from its data's shape rather than from hand-written widgets.

