# Agent prompt

Paste this into Claude Code in any other project:

```
Install Glass Kit: run `npx github:Briannzau/glass-kit init` in this repo and do anything it lists
under Next (INSTALL.md in that repo explains each step). Read its DESIGN.md before building any screen.

Then map this app's data sources onto widgets:
1. List every data source this app has (API routes, DB tables, hooks, stores), one line each,
   with what it returns and how fresh it is.
2. For each, pick a widget type from kit/widgets/examples (KPI, chart, list, progress,
   calendar, feed, globe) or write a new one with the same WidgetDefinition shape, and a
   variant. Say why in one line. Data hooks return undefined while loading.
3. Register them in one file, build the dashboard with <WidgetGrid defaultLayout={...}>
   (widths 3/4/5/6/8/12, rows 1-3), and mark widgets that show nothing private memberSafe.
4. Add a Settings > Appearance page with <Appearance preview={<StudioPreview />} />.
5. Verify at 1440 and 390 in light and dark, then run lint, tests and build.
Show me the data-source -> widget table before you build.
```
