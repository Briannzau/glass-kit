// Labeled sample data for the viz demo: a made-up software company's revenue team.
// Deterministic, so screenshots never shift. No real names, companies or money.
import type { BreakdownData, FunnelData, MetricData, ProgressSetData, ScatterData, TrendData } from './widgets'
import type { ListRow } from './patterns'

export const VIZ_SAMPLE_LABEL = 'Sample data'

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const MONTHS = ['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01', '2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01']
const month = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })

function walk(n: number, start: number, drift: number, swing: number, seed: number) {
  const r = seeded(seed)
  let v = start
  return Array.from({ length: n }, () => (v = Math.max(0, Math.round(v + drift + (r() - 0.5) * swing))))
}

const usd: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }

export interface VizSample {
  kpis: MetricData[]
  revenue: TrendData
  pipelineBySource: BreakdownData
  funnel: FunnelData
  quota: ProgressSetData
  accounts: ScatterData
  winRate: MetricData
  activity: TrendData
  risks: ListRow[]
}

export function vizSample(): VizSample {
  const rev = walk(12, 410_000, 18_000, 40_000, 7)
  const last = walk(12, 360_000, 12_000, 30_000, 11)
  const r = seeded(3)
  const names = ['Northwind', 'Bluefin', 'Copperline', 'Halcyon', 'Juniper', 'Larkspur', 'Meridian', 'Oakridge', 'Pinecrest', 'Quartz', 'Riverbend', 'Sable', 'Tidewater', 'Umber', 'Vantage', 'Willow', 'Yellowtail', 'Zephyr']
  return {
    kpis: [
      { label: 'Revenue this month', value: rev[11], previous: rev[10], deltaLabel: 'vs last month', format: usd, trend: rev },
      { label: 'Open pipeline', value: 2_480_000, previous: 2_210_000, deltaLabel: 'vs last month', format: usd, trend: walk(12, 1_900_000, 50_000, 120_000, 5) },
      { label: 'Win rate', value: 0.31, previous: 0.34, deltaLabel: 'vs last quarter', format: { style: 'percent' }, deltaMode: 'abs', trend: [0.28, 0.3, 0.29, 0.33, 0.34, 0.31] },
      { label: 'Days to close', value: 46, previous: 52, deltaLabel: 'vs last quarter', goodWhen: 'down', trend: [58, 55, 54, 52, 49, 46] },
    ],
    revenue: {
      series: [
        { name: 'This year', points: MONTHS.map((m, i) => ({ x: month(m), y: rev[i] })) },
        { name: 'Last year', points: MONTHS.map((m, i) => ({ x: month(m), y: last[i] })), muted: true },
      ],
      format: usd,
      target: { value: 600_000, label: 'Monthly target' },
      headline: { label: 'Revenue, last 12 months', value: rev.reduce((a, b) => a + b, 0), previous: last.reduce((a, b) => a + b, 0), deltaLabel: 'vs last year' },
      range: 'Last 12 months',
    },
    pipelineBySource: {
      parts: [
        { label: 'Outbound', value: 820_000 },
        { label: 'Partner referrals', value: 610_000 },
        { label: 'Inbound demo requests', value: 540_000 },
        { label: 'Events', value: 260_000 },
        { label: 'Existing customers', value: 190_000 },
        { label: 'Other', value: 60_000 },
      ],
      format: usd,
      range: 'Open pipeline',
    },
    funnel: {
      stages: [
        { label: 'Qualified', value: 184 },
        { label: 'Discovery', value: 121 },
        { label: 'Solution fit', value: 74 },
        { label: 'Proposal', value: 41 },
        { label: 'Won', value: 23 },
      ],
    },
    quota: {
      items: [
        { label: 'Team East', value: 1_140_000, max: 1_200_000, detail: '95% of quota' },
        { label: 'Team West', value: 820_000, max: 1_100_000, detail: '75% of quota' },
        { label: 'Team Central', value: 430_000, max: 900_000, detail: '48% of quota, 3 weeks left' },
      ],
      format: usd,
      goodWhen: 'up',
    },
    accounts: {
      points: names.map((n) => ({ label: n, x: Math.round(20_000 + r() * 280_000), y: Math.round(35 + r() * 62), group: r() > 0.5 ? 'Renewing this quarter' : 'Later' })),
      xLabel: 'Annual revenue',
      yLabel: 'Health score',
      xFormat: usd,
    },
    winRate: { label: 'Quarter to date', value: 1_640_000, max: 2_400_000, format: usd, goodWhen: 'up', caption: '68% of the quarter target' },
    activity: {
      series: [
        { name: 'Calls', points: MONTHS.slice(6).map((m, i) => ({ x: month(m), y: [210, 240, 228, 262, 281, 300][i] })) },
        { name: 'Emails', points: MONTHS.slice(6).map((m, i) => ({ x: month(m), y: [340, 310, 356, 372, 390, 405][i] })) },
        { name: 'Meetings', points: MONTHS.slice(6).map((m, i) => ({ x: month(m), y: [64, 70, 66, 78, 84, 91][i] })) },
      ],
      range: 'Last 6 months',
    },
    risks: [
      { primary: 'Halcyon', secondary: 'Renews in 18 days · usage down 22%', value: '$184K', status: { tone: 'negative', label: 'At risk' } },
      { primary: 'Meridian', secondary: 'No meeting in 41 days', value: '$96K', status: { tone: 'warning', label: 'Watch' } },
      { primary: 'Oakridge', secondary: 'Champion left the company', value: '$142K', status: { tone: 'warning', label: 'Watch' } },
      { primary: 'Quartz', secondary: 'Expansion call booked Thursday', value: '$61K', status: { tone: 'positive', label: 'Healthy' } },
      { primary: 'Bluefin', secondary: 'Open support escalation', value: '$77K', status: { tone: 'negative', label: 'At risk' } },
    ],
  }
}

// Raw rows for the "tiles from your data" demo (viz/schema.ts + viz/from-data.ts): two fictional
// tables shaped like a warehouse would hand them over. Deterministic, so screenshots stay stable.
export function sampleTables(today = '2026-12-07') {
  const owners = ['Ana', 'Ben', 'Cy', 'Dee', 'Eli']
  const regions = ['North America', 'Europe', 'APAC', 'LATAM']
  const stages = ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5']
  const names = ['Northwind', 'Contoso', 'Fabrikam', 'Tailspin', 'Litware', 'Proseware', 'Wingtip', 'Adatum', 'Lucerne', 'Coho', 'Fourth Coffee', 'Margie Travel']
  const at = (offset: number) => new Date(Date.parse(`${today}T12:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10)
  const opportunities = Array.from({ length: 48 }, (_, i) => ({
    id: `opp-${i + 1}`,
    name: `${names[i % names.length]} ${i < 12 ? 'renewal' : i < 30 ? 'expansion' : 'new'}`,
    amount: 6000 + ((i * 7919) % 54) * 1000,
    stage: stages[Math.min(4, Math.floor(((i * 37) % 100) / 22))],
    owner: owners[i % owners.length],
    region: regions[(i * 3) % regions.length],
    close_date: at(-170 + i * 5),
    win_rate: Math.round((0.15 + ((i * 13) % 70) / 100) * 100) / 100,
  }))
  const cities = [
    { city: 'New York', lat: 40.71, lon: -74.0 },
    { city: 'London', lat: 51.51, lon: -0.13 },
    { city: 'Berlin', lat: 52.52, lon: 13.4 },
    { city: 'Singapore', lat: 1.35, lon: 103.82 },
    { city: 'Sydney', lat: -33.87, lon: 151.21 },
    { city: 'Sao Paulo', lat: -23.55, lon: -46.63 },
  ]
  const slots = [['09:00', '09:30'], ['10:30', '11:30'], ['13:00', '14:00'], ['13:30', '14:15'], ['15:00', '16:00']]
  const meetings = Array.from({ length: 22 }, (_, i) => {
    const c = cities[i % cities.length]
    const [start, end] = slots[(i * 2) % slots.length]
    return { id: `m-${i + 1}`, title: `${names[(i * 5) % names.length]} ${i % 3 === 0 ? 'discovery' : i % 3 === 1 ? 'review' : 'check-in'}`, date: at(Math.floor(i / 3)), start, end, city: c.city, lat: c.lat, lon: c.lon, attendees: 2 + (i % 5) }
  })
  return { opportunities, meetings }
}
