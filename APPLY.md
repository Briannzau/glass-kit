# Apply the kit to an app (for agents)

Paste the block below into Claude Code in any project that already has Glass Kit installed (if not, follow [INSTALL.md](INSTALL.md) first). It turns text-heavy pages into the dashboard pattern in [DASHBOARDS.md](DASHBOARDS.md) without changing what data the app reads.

```
Apply the Glass Kit viz layer (src/glass/viz, rules in DASHBOARDS.md) to this app.
Don't change data fetching, auth or business logic; this is a presentation pass.

1. Inventory. List every page and every number or list it shows, one line each:
   page, the question a person opens it to answer, each data field (name, type, shape,
   where it comes from). Don't read files the inventory doesn't need.
2. Map. For each field pick the form from DASHBOARDS.md §3 (the data's job picks the
   chart) and the component or widget factory (§5). Map the app's records onto the
   widget's data shape in a small adapter function next to the page, never inside kit code.
   Set goodWhen for every delta (up for revenue, down for spend). Sentences that state a
   number or comparison become a Stat, DeltaBadge, Meter or chart; sentences that say what
   to do stay as text.
3. Lay out each page with the skeleton (§2): header, one KpiStrip (3 to 5 numbers), the
   one chart that answers the page's question (8 or 12 columns), then detail Panels in a
   DashGrid. Lists show 5 to 8 rows with "See all". Use WidgetGrid only where people
   arrange the page themselves.
4. Remove before you add: every panel must earn its place. If a page still looks busy,
   cut panels, don't shrink them.
5. Add tile from the data. Describe each warehouse table or API the app reads as a Table
   (columns with types: number, currency, percent, date, time, category, text, id, lat,
   lon, place; give a stage column its order). Register tilesFromData(tables, rows) once at
   startup so Add tile lists real tiles per table. Use inferColumns(rows) only to draft
   the description; fix the types by hand. Pre-aggregate big tables in the query.
6. Appearance. The app has one settings page for the look: render <Appearance /> there
   (Settings > Appearance). Remove any separate theme or template pickers. Keep every
   background and theme the app already had: register the app's own with
   registerBackground / registerTemplate so nothing a person picked disappears, and map
   old saved values onto kit ids in the app's persistence adapter.
7. Check at 1440 and 390 px, light and dark: no clipped labels, no horizontal scroll,
   no empty half-panels, 44px touch targets, no console errors (hydration included).
   Run the repo's lint, tests and build.

Before building, show the table: page | question | field -> form -> component.
```

## Mapping cheatsheet

| App data | Shape | Component |
|---|---|---|
| A total this period + last period | `MetricData` (`value`, `previous`) | `Stat` / `metricWidget` |
| A daily or monthly series | `Series` (`points: {x, y}[]`) | `TrendChart` / `trendWidget` |
| Spend vs budget, attainment vs quota | `{ value, max }` | `Gauge`, `Meter`, `progressSetWidget` |
| Totals by category, owner, source | `Part[]` | `BarChart` (ranked), `SegmentedBar` |
| Records by stage | `{ label, value }[]` in stage order | `Funnel` |
| Records with two measures | `ScatterPoint[]` | `Scatter` |
| Meetings, bills, appointments | `{ date, time, end?, title }` | `TimeGrid`, `calendarWidget` (Day, Week, Agenda) |
| Places with a number | `{ label, lat, lon, value }` | `globeWidget` (opt-in, `cobe`) |
| Any table | `Table` (columns + types) + rows | `suggestTiles`, `tilesFromData` (Add tile entries) |
| Items needing action | `ListRow[]` with `status` | `RowList` |

Keep adapters pure (records in, shape out) so they can be unit tested without the UI.
