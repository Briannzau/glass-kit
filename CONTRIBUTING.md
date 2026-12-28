# Contributing

Bug reports, new backgrounds, themes and widgets are welcome. For anything big, open an issue first so we can agree on the shape.

## Run it

Node 22.

```bash
npm install
npm run dev            # the demo on http://localhost:3200
npm test               # kit tests
npm run lint && npm run build
npm run test:install   # installs the kit into new Next and Vite apps and builds them
npm run test:browsers  # draws every background in Chrome, Firefox and WebKit (build and start the demo first)
```

`kit/` is the source. The demo runs a copy of it, made each time it starts, so after editing the kit run `npm run sync --workspace demo`.

## Add a background

1. Write `kit/components/background/scenes/<id>.ts`. [silk.ts](kit/components/background/scenes/silk.ts) is a short one to start from, and [glsl.ts](kit/components/background/scenes/glsl.ts) has the helpers.
2. Add the id in `kit/theme/types.ts`, `kit/theme/background.ts` and `scenes/index.ts`. TypeScript points at anything missing.
3. Check that it fills the frame at 1100 × 350 and 390 × 760, with the pointer in each corner, in light and dark.

It has to be your own work or under a license that allows redistribution. Shaders copied from sites that don't allow that can't go in.

## Add a theme

One entry in `kit/theme/templates.ts`. The tests check its contrast and its chart colors in both modes.

## Pull requests

- One change each, with a screenshot in light and dark if it's visible.
- Colors come from theme variables, never hex in a component.
- Everything works by keyboard and holds still under reduced motion.
- No new packages without a good reason in the pull request.
