# Glass Kit design language

The spec. Read this and you can rebuild the look in any stack; `kit/` is one implementation (React 19, Tailwind v4).

Screenshots: [`docs/screenshots/`](docs/screenshots/). Live reference: the [demo](https://glass-kit-demo.vercel.app).

---

## 1. Principles

1. **Three glass layers at most.** A page has a background, then one layer of glass panels (`.glass`), then content. Never glass on glass: anything inside a panel (stat chips, list rows, tracks) uses the flat `surface-2` fill (`rgba(text, 0.06)`); if a `.glass` does land inside another it renders as a flat tint with no second blur. The selected control inside a panel is the raised layer (`.glass-raised`). Sheets, menus and tooltips float above everything as the third layer (`.glass-sheet`).
2. **Content over chrome.** Panels have no heavy borders, no drop shadows at rest, no icons for decoration. A header is a 13px semibold title, an optional muted action, and a "…" menu. Everything else is the content.
3. **Numbers first.** The number is the largest thing in a panel. It uses the number font (`.num`: tabular, slightly tight). The label sits above it in muted text, one detail line sits below it in a semantic color.
4. **Calm center over a lively background.** Backgrounds can move (blobs drift, glyphs wave, a mesh flows), but a light radial wash of the ground color (`rgba(ground, 0.25)` ellipse at 55% 45%) sits on top of the simple ones, so the middle of the page, where the numbers are, stays quiet. Glass frost and the contrast guard do the rest.

---

## 2. Tokens

Every token is a CSS variable on `<html>`, written by the theme engine before first paint. Tailwind reads them through `@theme inline` (`bg-surface-2`, `text-muted`, `text-positive`, `bg-accent-1`, `rounded-xl` = `--radius`…).

### Color (base: you set these)

| Token | CSS var | Aurora default | Controls |
|---|---|---|---|
| background | `--bg`, `--bg-rgb` | `#07061a` | Page ground, globe base, calm-center wash |
| surfaceTint | `--surface-tint` (RGB triplet) | `255,255,255` | Glass fill color; derives border and track |
| text | `--text`, `--text-rgb` | `#f5f3ff` | Body copy, numbers, chart labels; derives muted |
| accentPrimary | `--accent-1`, `--accent-1-rgb` | `#a78bfa` | Focus ring, glow, gradient start, chart 1, active pills, progress fills, logo |
| accentSecondary | `--accent-2`, `--accent-2-rgb` | `#22d3ee` | Gradient end, chart 2, latest bar, background pool 2 |
| accentTertiary | `--accent-3`, `--accent-3-rgb` | `#f472b6` | Background pool 3, chart 3, glyph trail |
| positive | `--positive` | `#a3e635` | Gains, healthy states |
| negative | `--negative` | `#f472b6` | Losses, errors, over-limit cells and bars |
| warning | `--warning` | `#fbbf24` | Warnings, upcoming deadlines |
| chart[0..5] | `--chart-1`…`--chart-6` | derived (§3) | Series colors, in order |

### Color (derived: computed unless unlinked)

| Token | CSS var | Rule (dark / light) |
|---|---|---|
| textMuted | `--text-muted` | mix(text, background, 0.62 / 0.60) |
| border | `--border` | rgba(tint / text, 0.14 / 0.12) |
| track | `--track` | rgba(tint / text, 0.10 / 0.08) |
| focusRing | `--focus-ring` | = accentPrimary |
| glow | `--glow` | rgba(accentPrimary, 0.38 / 0.26) |
| gradientPrimary | `--gradient-primary` | `linear-gradient(135deg, accent-1, accent-2)` |

Short aliases the components use: `--background`, `--foreground`, `--muted`, `--surface` (= the glass fill), `--surface-2` (= `rgba(text, 0.06)`), `--border-strong` (= text at 22%). They are re-declared on any element with `data-mode`, so a scoped theme (ThemeScope) resolves them against its own tokens.

### Glass

The glass is liquid glass: clean, easy to see through, and still readable. A panel blurs whatever is behind it live (`backdrop-filter`, so it moves in the same frame as the background) and paints, top to bottom:

1. a radial sheen from the top left (`--glass-sheen-a`) and a short top-down sheen (`--glass-sheen-b`),
2. the smoky base (`--glass-base`: the ground mixed 14% toward white in dark, white in light) at See-through strength (`--glass-solid`),
3. a faint cool fill (`--glass-fill`, `rgb(226 236 246 / 0.05)` in dark).

Edges: a 1px border in ink at `borderStrength / 6` (0.1 by default), a crisp 1px top and left highlight, a faint darker bottom edge, a soft 28px inner glow, then stacked depth shadows. Dark glass dims its backdrop (`brightness(0.78)`, and lower behind a bright 3D scene, see section 6) so a bright crest behind a panel never drops muted text below 4.5:1.

| Setting | CSS var | Range | Default (dark / light) | Controls |
|---|---|---|---|---|
| opacity | `--glass-alpha` | 0 – 0.9 | 0.09 / 0.58 (per template) | See-through. Dark: base at twice the opacity + 10%, so 28% by default. Light: white at opacity + 35% (max 97%) |
| blur | `--glass-blur` | 0 – 48px | 24px | `backdrop-filter: blur()` |
| saturate | `--glass-saturate` | 100 – 240% | 160% / 140% | `backdrop-filter: saturate()` (light caps at 140%) |
| borderStrength | `--glass-border-strength` | 0 – 1 | 0.6 | Border = ink at strength ÷ 6 |
| specular | `data-specular` | on/off | on | Sheens and edge highlights; off leaves depth only |
| refraction | `data-refraction` | off / auto | off | SVG displacement (`#glass-refract`) in the backdrop filter; Chromium only |

**Panel styles** (`data-panel` on `<html>`, read from the settings): **Glass** (default, above); **Frosted** (blur ≥ 32): matte, the base at 86%, an 18px blur at 115% saturation, no sheen; **Flat** (blur 0): the solid base, no blur, no sheen. Background strength **Off** (`data-bg='off'`) makes panels solid too, since there is nothing to see through.

**Layers.** `.glass-raised` (a selected segment or tab): the base at 62% plus a little white, its own highlight and a small lift, no second blur. `.glass-sheet` (menus, sheets, tooltips, chart tooltips): the base at 78% (white 86% in light), the same sheens, an accent-tinted edge and the deepest shadow.

All of these are variables declared on the element that carries the theme, so a ThemeScope preview gets its own mode's glass.

### Shape, space, type, motion

| Token | CSS var | Default | Controls |
|---|---|---|---|
| radius | `--radius` | 18px (Noir 14), range 8 – 28 | Panels; `rounded-sm/md/lg` = ×0.33/0.5/0.66; inner pieces ≈ ×0.5 – 0.6 |
| gap | `--gap` | cozy 20px, compact 12px | Grid gutters, section spacing (phones use gap × 0.7) |
| pad | `--pad` | cozy 18px, compact 12px | Panel padding |
| font | `--font-body` | per template: Geist, Inter, Plus Jakarta Sans, Space Grotesk | Everything |
| number font | `--font-num` | same / Geist Mono / Space Grotesk | `.num` |
| ease | `--ease` | springy `cubic-bezier(.34,1.56,.64,1)` | Every CSS transition |
| duration | `--dur` | springy .55s, calm .4s, off 0s | Every CSS transition |

Body copy is 14px / 1.45. Panel titles 13px semibold. Labels 12 – 13px muted. Captions 11px. KPI numbers 24 – 34px semibold; hero numbers 30 – 36px.

---

## 3. Derived colors and the dependency map

Base colors feed derived tokens and many places in the UI. The Studio shows these as chips under each color so you know what a change will touch.

```
background ─┬─ page ground, globe base
            └─ textMuted (mixed with text)
surfaceTint ─┬─ border
             ├─ track
             └─ every glass panel
text ───────┬─ textMuted, body copy, chart labels
            └─ border/track in light mode
accentPrimary ─┬─ focusRing, glow, gradientPrimary
               ├─ chart[0], active pills, primary buttons, progress fills
               └─ logo, background pool 1, glyph glow
accentSecondary ─ gradientPrimary, chart[1], logo, pool 2, glyph shapes
accentTertiary ── chart[2], logo, pool 3, glyph trail
positive / negative / warning ─ semantic text, states, chart[3] (warning), chart[4] (positive)
```

**Chart palette.** Six series: accent 1, accent 2, accent 3, warning, positive, and accent 1 rotated 150°. Each keeps its hue from the theme, then `theme/palette.ts` moves it along lightness (and a little hue, when lightness isn't enough) until it separates from the series before it: at least 15 apart in full color and 8 as seen with red-green color blindness (OKLab × 100), and 3:1 against the page. Tested for every theme in both modes. Mono has only grays for its accents, so it gets as close as they allow.

**Linking.** A derived token is recomputed whenever its base changes, unless the user unlinks it (then it keeps their value). The chart palette links and unlinks as one.

---

## 4. Contrast guard

**Light mode** is clean white panels over a deep, saturated ground. A template's `background` stays pale, because it is the page color for Plain, Off and the parts inside panels. Every painted background starts from `--ground` instead: the same hue at full strength, solved to one luminance (0.13) so a blue ground and a green one look equally deep (`theme/ground.ts`). Accents are ink-dark in light mode so they read on white; backgrounds use brighter versions of them (`--glow-1/2/3-rgb`). Panels are near-solid white, muted text is 72% ink, and accents hold 3:1 on white.

**No text on the bare background.** Titles, section labels, captions and toolbars all get a panel.

Text sits on glass, so contrast is measured against the glass surface (`glassOver` in `theme/contrast.ts`, the same formula as the CSS): dark, the smoky base at twice the opacity + 10% and the cool fill over the ground; light, white at opacity + 35% over the ground.

| What | Minimum | Why |
|---|---|---|
| text | 4.5:1 | Body copy |
| positive, negative, warning | 4.5:1 | Printed as small text ("+8.2% vs last week") |
| textMuted | 3:1 | Labels and captions; large-text bar |

- Templates are built to pass: semantic colors are walked in lightness (2.5% steps, away from the surface) until they pass before the theme is created.
- The Studio never blocks a change. When a token fails it shows the ratio and a **Fix** button that walks that token until it passes.
- Old saved themes carrying a template's raw (pre-fix) semantic colors are upgraded on load; the user's own picks are kept.
- **Glyph opacity** has its own guard: the field paints at up to 0.9 (dark) / 0.85 (light) and steps down by 0.05 until body text on glass passes 4.5:1, assuming the strongest accent ink under it (dark also holds large text on the bare ground to 3:1). Floor 0.5 / 0.35.

---

## 5. Templates

Thirteen templates, each in light and dark. A template sets colors, glass (opacity, blur), body font, number font, radius and default background. The exact values are in [`kit/theme/templates.ts`](kit/theme/templates.ts).

| Template | Made for | Accents | Default background |
|---|---|---|---|
| Aurora (default) | dark | violet, cyan, pink | Flowing waves |
| Prism | light | violet, pink, blue | Blobs |
| Noir | dark | lime, pink, cyan | Glow |
| Sunset | dark | orange, pink, yellow | Blobs |
| Ocean | dark | cyan, blue, violet | Blobs |
| Matcha | light | green, teal, amber | Blobs |
| Candy | light | pink, violet, cyan | Blobs |
| Forest | dark | lime, emerald, yellow | Strands |
| Neon | dark | magenta, cyan, lime | Galaxy |
| Lavender | light | violet, pink, teal | Silk |
| Paper | light | rust, teal, violet | Dot grid |
| High contrast | dark | pale yellow, sky, mint | Plain |
| Mono | dark | grays | Glyph |

**The pair (flipTemplate).** A template can bring its own hand-tuned pair (`Template.pair`). Without one, it is derived: ground becomes the primary accent mixed into near-white (5%) or near-black (6%); ink becomes the accent mixed into near-black (12%) or near-white (6%). Accents too bright for a light ground (lightness > 0.55) drop to 0.48; accents too dark for a dark ground (< 0.5) rise to 0.62. Glass becomes 0.58 opacity (light, blur ≥ 24) or 0.09 (dark).

**Picking a template** takes its colors, glass and fonts, and keeps the user's motion preset, hover lift, cursor follow, density, and (if they picked one) their background. **Switching mode** keeps glass, motion and layout and takes the paired colors.

**Your own.** `registerTemplate(template)` adds a brand template next to the built-in ones (same shape, optional `radius`); registering an existing id replaces it.

---

## 6. Backgrounds

Any background on any template, in either mode. A picked background is *pinned* and survives every template and mode switch until the user chooses "Template default" (tested in `kit/theme/registry.test.ts` and `background.test.ts`).

| Id | Look | Motion | Cost |
|---|---|---|---|
| `static` | Three radial glows in accents 1/2/3 (20/15/10% dark, 75/65/50% light) at top-left, bottom-right, top-right | none | CSS only |
| `blobs` | Three blurred pools (80px blur; 55, 50, 32 vmax) at 34/26/20% alpha dark, 70/60/50% light | 22s drift; with cursor follow, pools spring against the pointer (±24px / ±18px) | CSS + transforms |
| `glyph` | A canvas field of characters in the accents with waves and a cursor trail, over the static glows | waves, trail; pauses off-screen and in hidden tabs | Canvas, lazy-loaded |
| `mesh-shader` | A slow WebGL color mesh of background + three accents at 70% | slow flow (speed 0.25) | WebGL, lazy, opt-in package |
| `waves` | Flowing waves: heavy cloth rolling away to a ridge under a dark sky | folds drift toward you; the cloth rises under the pointer, clicks ripple | WebGL2, lazy, no package |
| `silk` | Satin folds with a soft sheen running along each crease | slow drape; answers the pointer and clicks | WebGL2, lazy, no package |
| `liquid` | Polished metal bending the lights of a dark studio | slow warp; answers the pointer and clicks | WebGL2, lazy, no package |
| `fluted` | Colored light behind vertical ribs of glass | lamps drift; answers the pointer and clicks | WebGL2, lazy, no package |
| `horizon` | A planet's rim at sunrise, with stars above it | sun slides along the rim; answers the pointer and clicks | WebGL2, lazy, no package |
| `aurora` | Tall curtains of light over a dark sky | sway and lift; answers the pointer and clicks | WebGL2, lazy, no package |
| `strands` | Wide ribbons woven from thousands of beads, soft and out of focus until the pointer brings them sharp | packets of lit beads run along the threads; focus follows the pointer, and wanders by itself when idle | WebGL2, lazy, no package |
| `spiral` | A spiral galaxy of stars and lit dust around a burning core | turns slowly; answers the pointer and clicks | WebGL2, lazy, no package |
| `tide` | A night sea of points out to the horizon | swell; answers the pointer and clicks | WebGL2, lazy, no package |

**On their own.** `LiveBackground` draws any 3D scene from plain props (`scene`, `colors`, `background`, `light`), with no provider, theme or stylesheet, for a site that wants one hero and nothing else.

The simple backgrounds sit under the calm-center wash (principle 4). The 3D scenes run edge to edge untouched, because every piece of text sits on glass, page titles included (`PageHeader`). With motion off (preset, or the OS unless overridden) or the tab hidden, backgrounds hold still.

**The 3D scenes** (`components/background/scenes/`) are our own code with no dependency: one WebGL2 stage (`stage.ts`), shared shader helpers (`glsl.ts`), a film pass (`film.ts`) and one small file per scene. What makes a scene look right, and what a new one has to do:

- **Fill the frame.** Every scene runs past all four edges at any window shape. Size things from `span()`, never from a fixed width, and check 1100 × 350 and 390 × 760.
- **Light, not objects.** Start from near black and add light in one leading hue, with the other accents as hints. The brightest spots burn toward white (`hot()`), and edges fall off softly.
- **Develop it like film.** Scenes draw in high dynamic range; the film pass adds bloom, a tone curve, grain (which also hides banding) and a vignette. On light themes the shadows are the deep ground instead of black, and light climbs out of it the same way.
- **Move slowly, answer locally.** Slow drift, a swell where the pointer is (`near()`), a ripple on click (`ripple()`), and a one second reveal on arrival.

People can tune speed, glow and grain (`motion.scene`, a `SceneLook`). Scenes draw on an adaptive pixel budget, pause off-screen and in hidden tabs, and hold one still frame when motion is off. Without WebGL2 the static glows show instead. `sceneGuard` (`theme/background.ts`) keeps text readable over the brightest patch, including white-hot cores (`SCENE_HEAT`): dark panels dim what is behind them more (`--scene-dim`, down to 0.5), and only if that isn't enough does the scene fade. Never port a third-party background into the kit unless its license allows redistributing it.

**Your own.** `registerBackground(id, Component, { label, hint })`. The component fills its parent and gets `{ theme, still, follow }`. It shows in the Studio's Background tab and can be saved in a theme. The built-ins register the same way. A saved id with nothing registered falls back to `static` at render and is kept in the theme.

---

## 7. The 12-column widget grid

| Width | Columns | Row height | Gap |
|---|---|---|---|
| ≥ 1024px (lg) | 12, in half steps | 9.5rem rows, in sixteenths; tiles are half a row to 8 rows tall | `--gap` |
| 768 – 1023px (md) | 6 | the same rows | `--gap` |
| < 768px | 2 | content height, with floors | `--gap` × 0.7 |

- **Any size.** A tile is 2 to 12 columns wide and half a row to 8 rows tall. Give new widgets a `defaultSize`; people take it from there.
- **No empty space, ever.** `pack()` fills the page like a wall: it finds the lowest open stretch, lays the next tiles along it, and hands space too small for the next tile to the tiles already there. No holes at the end of a row, under a short tile or at the bottom of the page.
- **Neighbors share an edge.** Making a tile wider makes the one beside it narrower, instead of pushing it to the next line. A neighbor that would get under 2 columns moves down.
- Tablets: tiles under 6 columns take half the width, everything else all of it, packed the same way.
- Phones: small tiles pair up two across, and one without a partner takes the row. Height floors: 8rem, 18rem from 1.5 rows, 24rem from 2.5.
- Widgets get the size on screen in `instance.cols` and `instance.rows`, as fractions. Compare with `< 1.5`, not `=== 1`, and show less when short. What still doesn't fit scrolls inside the tile.
- A layout is an ordered list of `{ id, type, variant, cols, rows, options }`, max 24 tiles, validated on every read (unknown types dropped, bad variants reset, sizes repaired, options limited to 12 primitive values).

**Sizing.** Hover a tile's edge or corner on desktop and drag it, at any time. Drag a tile by its title bar to move it. Escape cancels; double-click the bottom edge to fit the content. The "…" menu has **Small, Medium, Large, Fill the row** and **Fit to content**. Every change can be undone.

**Edit layout.** A toggle shows every handle, with a gentle 0.25° wiggle: a grip pill at the top (drag to reorder; focus it and use arrow keys to move by one) and a corner (drag, or focus it and use the arrow keys to size). The "…" menu gains Move earlier/later and Remove. The toolbar gains **Add tile** (a right sheet with search, categories and a live half-scale preview of each widget) and **Reset**.

**Any page.** `PanelGrid` gives a page of panels the same freedom: pass `panels` (`{ id, title, cols, content }`), and each is as tall as its content until someone sizes it. A panel moves by its title bar and sizes from its edges; pressing the corner opens the size menu, with Move earlier, Move later and Reset this page. The arrangement is kept in the browser (`storageKey`) or by your server (`initial`, `onChange`), and Undo stays in reach after a change. Give charts and maps a `rows`, since they take any height.

`FreeGrid` is the grid under both, with no storage and no registry. `useTile()` inside a tile tells it its size and can change it.

---

## 8. Widget card anatomy

```
┌──────────────────────────────────────────── .glass .lift, radius --radius
│ Title (13px semibold)        [action] [ … ]  header ≥ 44px, padding --pad
│
│ 12,480                       ← value: .num, 24–34px semibold
│ +8.2% vs last week           ← sub: 12px, semantic color
│
│ ▁▂▃▅▆▇  body: chart, list, rings…  fills the rest; inner pieces bg-surface-2
└──────────────────────────────────────────────
```

- **Header:** title (a link if the widget has a page), optional muted action ("30D", "All systems normal"), then the **"…" menu**: Style (variants), Size (Small, Medium, Large, Fill the row, Fit to content), and in edit mode Move earlier, Move later, Remove. 44px target on phones.
- **Value:** the one number. Animated with NumberFlow (only changing digits roll), formatted with `Intl.NumberFormat` options.
- **Sub:** one line, semantic color: positive, negative, warning or muted.
- **Body:** fills the remaining height (`flex-1 min-h-0`), scrolls if it must.
- **Hover:** `.lift` rises 3px and scales 1.008 with a `--glow` shadow; with cursor follow, a 240px accent spotlight (14%) springs after the pointer.
- **Skeleton:** while `useData()` returns `undefined`, a glass panel with shimmering bars in the shape of the content (label, value, chart). No spinners on cards.
- **Empty:** one centered muted line ("No data yet") and an optional action.
- **Error:** a widget that throws renders its card with "This widget couldn't load"; the rest of the grid keeps working.
- **Hero variant:** `bare` card with `--gradient-primary` filling it, a white radial highlight top-right, white text.

---

## 9. Variants

A widget is one data shape with several ways to draw it. The user switches variants from the "…" menu; the choice is saved per tile, and a per-type default (`prefs.defaults[type]`) sets what new tiles start in.

| Example widget | Variants |
|---|---|
| KPI | Card + sparkline · Card + progress · Gradient hero · Stat strip |
| Chart | Line hero (scrub-able running total) · Area · Bars |
| List | Rows · Ranked |
| Progress | Rings · Pills · Bars |
| Calendar | Week strip · Agenda only |
| Feed | Timeline · Compact |
| Globe | Spinning · Still |

Rules: every variant reads the same data; variants never fetch; the first variant (or `defaultVariant`) is the fallback for an unknown saved id.

---

## 10. Motion

| Preset | Ease | Duration | Entrance (charts, fills) | Use |
|---|---|---|---|---|
| Springy (default) | `cubic-bezier(.34,1.56,.64,1)` | .55s | 1.1s, slight overshoot | Lively |
| Calm | `cubic-bezier(.22,1,.36,1)` | .4s | 0.8s, no overshoot | Quiet |
| Off | linear | 0s | instant | No motion |

What moves: hover lift; press (scale 0.96, 0.18s); chart draw-in (a clip rect reveals lines left to right; bars grow from the bottom, staggered 12ms; donut segments sweep, staggered 60ms); progress fills grow from 0 (`.grow-x`); NumberFlow digit rolls (750ms springy / 500ms calm); background drift; edit-mode wiggle; logo pulse ring.

**Reduced motion.** If the OS asks for reduced motion, the effective preset is Off (CSS durations 0, `data-motion="off"`, Motion's `reducedMotion="always"`, backgrounds and globe still, numbers jump) **unless** the user explicitly picks Springy or Calm in the Studio (stored as `overrideReducedMotion`). The boot script applies this before first paint.

**Performance.** WebGL and canvas pieces (glyph, mesh, globe) load lazily, only when used. All of them pause off-screen (IntersectionObserver) and while the tab is hidden (`visibilitychange`).

---

## 11. Mobile (390px first)

- Design at **390 × 844**. Everything must work there: one column of tiles (small KPIs two across), no horizontal page scroll, 16px side gutters.
- **44px touch targets** for every control: buttons, menu triggers, tabs, switches (44px hit area around a 24px track), calendar days, grip handles.
- Inputs are **16px** on phones so iOS Safari doesn't zoom on focus.
- **iOS Safari PWA:** `viewport-fit=cover`; pad with `env(safe-area-inset-*)` (header top, sheets bottom); `apple-mobile-web-app-capable`, `black-translucent` status bar; `theme-color` for both schemes. Refraction is Chromium-only, so iOS shows plain blur. Backdrop is `position: fixed` behind the app.
- Studio tabs become one horizontally scrolling segmented control; the selected tab scrolls into view.
- Sheets: bottom sheet or full-screen right sheet on phones, 400px right panel from md.

---

## 12. Accessibility

- **Focus:** every focusable element shows a 2px `--focus-ring` outline, 2px offset (`:focus-visible`).
- **Icon buttons** always carry `aria-label` ("Switch to light mode", "Traffic options", "Close"). Icons are `aria-hidden`.
- **Charts** are `role="img"` with an `aria-label` that states the point in words ("Visits, last 30 days: 122,644, up 18,284 from last period"). Rings and bars name their percent. The globe has a text summary and is keyboard-rotatable.
- **Menus, dialogs, tabs:** Radix primitives (keyboard, focus trap, Escape). Studio tabs follow WAI-ARIA (arrows, Home/End). Segmented controls are radiogroups; toggles are `role="switch"`.
- **Edit layout** is keyboard-complete: grip = arrow keys to move (announced in a live region), resize handle = `role="slider"` with ←/→, "…" menu has Move earlier/later.
- **Contrast** per §4. Status is never color alone: feeds include a hidden status word; over-limit bars also differ in summary text.
- **Motion** per §10.

---

## 13. Do / don't

| Do | Don't |
|---|---|
| One glass layer; inner pieces on `bg-surface-2` | Put a `.glass` inside a `.glass` |
| Make the number the biggest thing; label above, one sub line below | Lead with an icon, a big title or a paragraph |
| Let the background move and keep the center calm | Remove the calm-center wash or stack two moving backgrounds |
| Use semantic colors for meaning (positive/negative/warning) | Use accents for good/bad, or color alone for status |
| Give every chart a sentence (`aria-label`) | Ship a chart a screen reader can't read |
| Show a shaped skeleton while loading | Put a spinner in a card |
| Respect reduced motion and pause off-screen | Run WebGL in a hidden tab |
| Size controls to 44px on phones | Ship 28px icon buttons on mobile |
| Let any background run on any template, and keep the user's pick | Tie a background to a template |
| Read every token from CSS variables | Hard-code a hex in a component |

Reference screenshots (demo data):

| | |
|---|---|
| Do: one layer, numbers first, calm center ![](docs/screenshots/dashboard-aurora-dark-1440.jpg) | Do: same layout in light, contrast-guarded semantics ![](docs/screenshots/dashboard-prism-light-1440.jpg) |
| Do: glyph on a light template, text still passes ![](docs/screenshots/backgrounds/glyph-prism-light-1440.jpg) | Do: 390px, stacked tiles, 44px controls ![](docs/screenshots/dashboard-candy-light-390.jpg) |

