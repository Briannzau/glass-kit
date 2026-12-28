# Agent guide

For coding agents working on this repo. People: start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Where things are

| Path | What it is |
|---|---|
| `kit/` | The source people copy into their app. React 19, Tailwind 4, relative imports only |
| `kit/theme/` | Themes (`templates.ts`), derived colors, contrast guard, chart color solver (`palette.ts`) |
| `kit/styles/glass.css` | The glass itself: tokens, the three layers, panel styles |
| `kit/components/background/` | Background registry; the 3D scenes are in `scenes/` |
| `kit/widgets/` | Grid, layout, registry; `examples/` has the ready-made widgets |
| `kit/viz/` | Charts, page patterns, tiles made from table rows |
| `bin/glass-kit.mjs` | The installer (`init`, `add backgrounds`, `update`) |
| `demo/` | A Next app that copies `kit/` into `demo/src/glass` (gitignored) before dev, build and lint |

[DESIGN.md](DESIGN.md) is the spec for the look, [DASHBOARDS.md](DASHBOARDS.md) for charts and pages, and [DECISIONS.md](DECISIONS.md) says why things are the way they are.

## Rules for kit code

- Never put glass on glass, and never put text on the bare background. Read DESIGN.md before adding a component.
- Colors come from CSS variables only. No hex in components.
- Every chart gets `role="img"` and a sentence. Every icon button gets an `aria-label`. Touch targets are 44px on phones. Reduced motion is respected.
- A new package needs a line in INSTALL.md saying what breaks without it, and an entry in DECISIONS.md.
- No app logic, network calls or personal data in `kit/`.

## Before a pull request

- Run `npm test`, `npm run lint` and `npm run build`. If you touched the installer or a package, run `npm run test:install`.
- For a visual change, run `npm run screenshots` with the built demo running, and commit the images that changed.
- Write commit titles, pull request titles, changelog lines and code comments the way a polished product would: name the improvement and the part it touches. "Rebalance the monogram and logo assets", not a play-by-play of the edit. Skip throwaway or chatty wording.
- Add a line to CHANGELOG.md if people using the kit would notice.
- Don't merge or release unless the person you work for asked for it.
