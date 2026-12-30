# Changelog

## Unreleased

**New**

- **Free sizing for tiles:** drag any edge or corner of a tile in `WidgetGrid`, or pick Small, Medium, Large, Fill the row or Fit to content. Neighbors give or take the room, and the page never shows an empty space. Every layout change can be undone.
- **`PanelGrid`** brings the same freedom to any page made of panels: each fits its content until someone sizes it, moves by its title bar, and stays where they put it.
- **`FreeGrid`** is the grid under both, for layouts you save yourself. `pack()` is the layout on its own, with no React.

**Improved**

- Pages balance themselves better: panels end level where that leaves less empty space inside them, and a panel that fits its content is never cut to line up with a neighbor.
- Whatever follows a `FreeGrid` or `PanelGrid` keeps the page's own spacing.
- Built-in widgets adapt to short and tall tiles, and content that doesn't fit scrolls inside its tile.
- `Cols` and `Rows` are plain numbers now, so `COLS`, `ROWS` and `snapCols` are gone. Saved layouts keep working.

- **Immersive light mode:** every light theme now sets its white glass over a deep, saturated ground, and the 3D scenes glow with true shadows and bright highlights. New CSS variables: `--ground` and `--glow-1-rgb` to `--glow-3-rgb`. `LiveBackground` with `light` gets the same treatment.
- Mono and Paper have retuned light colors: neutral silver, and warm terracotta.
- **Rebalanced monogram:** both letters of a `Monogram` now share the same visual weight. Custom pairs fit best with the first letter inside x 1-36 and the second inside x 31-63.

**Fixed**

- `npm run brand` builds the logo files on a fresh clone.

## 0.2.0 (2026-12-28)

**New**

- **Flowing waves**, a ninth 3D background, and the new default for Aurora.
- **One command to install:** `glass-kit init` copies the kit, installs packages and wires up Next or Vite. `glass-kit update` brings in newer files and keeps the ones you edited.
- **Backgrounds on their own:** `LiveBackground` needs nothing but React. `glass-kit add backgrounds` copies only that part.
- **A glass logo:** two letters in your theme's colors (`Monogram`, and `letters` or `src` on `Logo`).
- `ThemeProvider` takes `defaultTheme`, the look people see until they pick their own.
- A Components page in the demo, with the code for each example.
- Every page and background is checked in Chrome, Firefox and WebKit (Safari's engine).

**Fixed**

- `WidgetGrid`'s `registry` prop didn't reach its tiles, so widgets registered only there never showed.
- Installing without the globe widget failed to compile.
- Chart colors were too close for color-blind readers. Every theme now passes in light and dark.
- A theme set as the app starts, from a link for example, was overwritten by the saved one.

**Changed**

- The globe and the mesh background are now added with `--with-globe` and `--with-mesh`. They used to be included unless you opted out.
- Default chart colors shift slightly, because of the fix above.
- The `GlobeData` and `GlobePlace` types moved to `widgets/examples/shared`.

## 0.1.0 (2026-11-15 to 2026-12-24)

The first versions: themes, glass, the widget grid, charts, eight 3D backgrounds and the Appearance page.
