<p align="center"><img src="docs/brand/glass-kit.svg" width="112" alt="Glass Kit"></p>
<h1 align="center">Glass Kit</h1>
<p align="center">Liquid glass panels, live 3D backgrounds and dashboards people can rearrange.<br>For React and Tailwind. You own the code.</p>
<p align="center"><a href="https://glass-kit-demo.vercel.app"><b>Live demo</b></a> · <a href="https://glass-kit-demo.vercel.app/components">Components</a> · <a href="INSTALL.md">Install</a> · <a href="DESIGN.md">Design guide</a></p>

![The dashboard on glass over live 3D backgrounds, switching from dark to light and through five themes](docs/screenshots/preview.webp)

## Start

In a Next (App Router) or Vite app with React 19:

```bash
npx github:Briannzau/glass-kit init
```

That copies the kit into `src/glass`, installs what it needs, wires it in and leaves an example page to copy from.

Only want the backgrounds? They need nothing but React:

```bash
npx github:Briannzau/glass-kit add backgrounds
```

```tsx
<section style={{ position: 'relative', height: 480 }}>
  <LiveBackground scene="waves" colors={['#a3e635']} />
</section>
```

## What you get

- **Nine live 3D backgrounds.** Flowing waves, Silk, Liquid chrome, Fluted glass, Horizon, Aurora, Strands, Galaxy and Tide. They take your colors, answer the pointer, and pause off screen. Written from scratch in WebGL2, no 3D library.
- **13 themes, each in light and dark.** Text contrast is checked in code, and chart colors stay apart for color-blind readers.
- **Dashboards people make their own.** Drag any edge to size a tile and its neighbors make room, so there is never an empty space. Move, add and undo, by mouse, touch or keyboard. Layouts save to the browser or to your backend.
- **Charts and widgets.** Trends, bars, gauges, funnels, calendars, now playing, weather and more. Give them plain data.
- **An Appearance page for your users.** Theme, background, panels, motion and type, in one component.
- **No flash.** The saved theme paints before the page shows.

![Every background, in one theme](docs/screenshots/backgrounds.jpg)

## Why copy the code instead of installing a package?

You can change anything without fighting a library, and nothing breaks because of someone else's release. When the kit improves, `glass-kit update` brings the new files in and leaves the ones you edited alone.

## Good to know

| | |
|---|---|
| **Works with** | React 19 and Tailwind 4. Every change is tested by installing into a new Next 16 app and a new Vite app |
| **Browsers** | Current Chrome, Edge, Firefox and Safari. Pages and backgrounds are checked in all three engines |
| **Installs** | motion, number-flow and four Radix packages. The backgrounds alone install nothing |
| **Accessibility** | Dashboards, menus and controls work by keyboard, charts carry a table for screen readers, and motion stops for people who ask for that |
| **Slow machines** | Backgrounds lower their resolution to keep up, and show a still glow without WebGL2 |
| **Private by default** | No tracking and no network calls. Settings stay in the browser unless you save them elsewhere |
| **Not for you if** | You don't use React and Tailwind. [DESIGN.md](DESIGN.md) still explains how to rebuild the look in any stack |

## Building with an AI agent

Paste [AGENT_PROMPT.md](AGENT_PROMPT.md) into your coding agent. It installs the kit, maps your data to widgets and follows the design rules. [APPLY.md](APPLY.md) does the same for turning text-heavy pages into dashboards.

## Read more

| | |
|---|---|
| [INSTALL.md](INSTALL.md) | Every step by hand, saving settings to your backend, your own themes and backgrounds |
| [DESIGN.md](DESIGN.md) | The rules behind the look |
| [DASHBOARDS.md](DASHBOARDS.md) | Charts, page patterns and widgets |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Run it locally, add a background or a theme |
| [CHANGELOG.md](CHANGELOG.md) | What changed |

[MIT](LICENSE). Third-party notices are in [THIRD_PARTY.md](THIRD_PARTY.md).
