# Dashboards: the viz layer

How Glass Kit pages look when they're about numbers. [DESIGN.md](DESIGN.md) covers the glass, themes and grid. This file covers what goes *on* the glass: charts, widgets and the page skeleton every tool shares. [APPLY.md](APPLY.md) explains how an agent applies it to an existing app.

Code: `kit/viz/`. Live reference: the demo's `/dashboards` page. Screenshots: `docs/screenshots/dashboards-*.jpg`.

---

## 1. The bar

A page about numbers answers its question with a picture in under five seconds. Busy pages fail because the answer is a sentence ("3 of 8 rooms are booked. Two more open on Friday.") repeated down a list. The fix is to remove things, not restyle them.

1. **One question per page.** Before building, write it down: "Are we on track this quarter?", "Where is my money going?" The biggest thing on the page answers it.
2. **Number, then picture, then detail.** A KPI strip on top, the one chart that answers the question, then panels for the detail. Text tables come last, or on their own page.
3. **Visual over sentence.** If a sentence states a number or a comparison, it should be a chart, a meter or a delta badge. Keep sentences for what to *do*.
4. **Five to eight rows, then "See all".** Long lists live on their own page.
5. **Color means something.** One accent for "the data", semantic colors (positive, warning, negative) only for good and bad, gray for comparison. Never color alone: a word, an arrow or a label goes with it.
6. **Calm.** Fewer, larger panels. Hairline grids, thin marks, generous padding. No icon unless it's a control.

## 2. The page skeleton

Every tool page uses the same four parts, top to bottom:

| Part | Component | Rule |
|---|---|---|
| Header | `PageHeader` | Title, one muted line, actions on the right. Or the app's own header. |
| KPI strip | `KpiStrip` | 3 to 5 numbers in **one** panel, split by hairlines, never a row of separate cards. Each: label, number, delta vs a named period, optional sparkline. |
| Answer | `Panel span={8}` + a chart | The one chart that answers the page's question. 8 or 12 columns wide. A gauge or a short list can sit beside it in 4. |
| Detail | `Panel` in a `DashGrid` | Breakdowns, rankings, short lists. Each panel one idea. 4, 6 or 12 columns. |

Grids: `PanelGrid` for report pages: panels fit their content, leave no gaps, and people can size and move them. `DashGrid` for pages that should stay fixed (12 columns on desktop, 2 on tablet, 1 on phone). `WidgetGrid` (DESIGN.md §7) for pages people arrange themselves, like a Home dashboard.

## 3. Pick the form

What job does the data do? The job picks the chart.

| The data is… | Use | Component |
|---|---|---|
| One number that matters | Stat with delta and sparkline | `Stat`, `metricWidget` (variants: number + trend, number, gauge, ring) |
| A number against a ceiling (budget, quota, target) | Gauge (one) or meters (several) | `Gauge`, `Meter`, `Ring`, `progressSetWidget` |
| A measure over time | Area (one series) or lines (2 to 4), optional target line and a muted comparison | `TrendChart`, `trendWidget` |
| Counts per period | Columns, latest highlighted | `BarChart orientation="vertical" highlight="last"` |
| A total split by category, ranked | Horizontal bars, biggest first | `BarChart` (goes horizontal by itself when a label is longer than 8 characters), `breakdownWidget` |
| Share of a whole (≤ 6 parts) | Segmented bar | `SegmentedBar`, `breakdownWidget` variant "Share of total" |
| Stages in order | Funnel with step rates | `Funnel`, `funnelWidget` |
| Two measures per item (size vs health) | Scatter | `Scatter`, `scatterWidget` |
| Things that need action | Short list with a status dot and word | `RowList` |
| Activity by day | Calendar heatmap | `Heatmap` (core charts) |

Not a chart: a single bar, a two-slice pie, or eight colors when the story is one number. Use a stat instead.

## 4. Chart rules

These are built in; follow them when you write a new chart.

- **Marks.** Lines 2px. Bars at most 24px thick, 4px rounded at the data end, square at the baseline, 2px gap between stacked segments. Dots 8px with a 2px ring in the page color.
- **Axes.** Solid 1px gridlines in `--track`, 3 or 4 clean ticks (0 / 200K / 400K), full numbers under 10,000 and compact above. No axis lines, no dashed grids.
- **One axis.** Never two y-scales on one chart. Two measures, two charts.
- **Labels.** Label the end of a line, the highlighted bar, never every point. Text uses text colors, never the series color. Labels never clip: bar charts turn horizontal and cut labels at 24 characters with the full text on hover.
- **Series color.** In a fixed order: `--chart-1`, `-2`, `-3`, `-6`, `-4`, `-5` (the last two sit near the warning and positive hues, so they come last). Color follows the entity, so a filter never repaints survivors. Four series at most; fold the rest into "Other".
- **Comparison.** Last period, last year or a budget is a thin dashed gray line (`muted: true`), never filled.
- **Legend.** Always for two or more series; never for one (the title names it).
- **Hover.** Crosshair and tooltip on lines, per-bar tooltip on bars, nearest-point on scatter. Hover never gates a value: every chart also renders a hidden table and a sentence (`role="img"` + `aria-label`).
- **Motion.** Lines reveal left to right, bars grow from the baseline, rings sweep. All follow the theme's motion preset and reduced motion.
- **Numbers.** `fmt()` pins `minimumFractionDigits: 0` so server and browser format the same (otherwise hydration fails on currency).

**Known limit.** Theme chart palettes are derived from each template's accents, so multi-series colors aren't checked for color-blind separation. The kit compensates with legends, direct labels and gaps; prefer one series per chart.

## 5. Widgets are data contracts

A widget is a data shape plus the ways to draw it. An app maps its records onto the shape; the widget chooses the visual; the person switches the visual from the "…" menu. Variants never fetch and never change the data.

| Factory | Data shape | Variants |
|---|---|---|
| `metricWidget` | `MetricData`: label, value, format, previous or delta, goodWhen, trend[], max, caption | Number + trend · Number only · Gauge · Ring |
| `trendWidget` | `TrendData`: series[] (name, points {x, y}, muted), format, target, headline, range | Area · Lines · Columns · Stacked area |
| `breakdownWidget` | `BreakdownData`: parts {label, value, href}, format, limit, headline, top, seeAll | Ranked bars · Share of total · Columns |
| `progressSetWidget` | `ProgressSetData`: items {label, value, max, detail, href}, goodWhen | Meters · Rings |
| `funnelWidget` | `FunnelData`: stages {label, value, href} | Funnel · Columns |
| `scatterWidget` | `ScatterData`: points {label, x, y, group}, axis labels and formats | Scatter |

The core examples (KPI, chart, list, progress, calendar, feed, globe) still work; the viz factories are the recommended set for new dashboards.

```tsx
import { metricWidget, trendWidget } from '@/glass/viz/widgets'

widgets.register(metricWidget({ id: 'mrr', title: 'Revenue', useData: useRevenueMetric }))
widgets.register(trendWidget({ id: 'signups', title: 'Sign-ups', useData: useSignupTrend, defaultVariant: 'bars' }))
```

`goodWhen` decides delta color: `'up'` for revenue, `'down'` for spend or days to close, `'neutral'` when neither.

## 6. Do / don't

| Do | Don't |
|---|---|
| One KPI strip panel with 3 to 5 numbers | A row of six separate KPI cards |
| A chart that answers the page's question, 8+ columns wide | A page of text rows with numbers inside sentences |
| A delta badge ("↑ 12% vs last month") | "Up 12 percent compared with the prior month" |
| A meter for anything against a target | "430K of 900K quota" as text |
| Five rows and "See all" | A 40-row list on a dashboard |
| Status dot + word | Color alone, or a paragraph per row |
| Gray dashed comparison line | Two saturated lines that compete |
| Horizontal bars for long labels | Rotated or clipped axis labels |
