// Labeled sample data for the example widgets: one made-up person's week.
// Deterministic (seeded), so previews and screenshots never shift. Replace with your own sources.
import type { Point } from '../charts/Charts'
import type { CalendarData } from './Calendar'
import type { ChartData } from './Chart'
import type { LightsData } from './everyday/Lights'
import type { NowPlayingData } from './everyday/NowPlaying'
import type { RingsData } from './everyday/Rings'
import type { SleepData } from './everyday/Sleep'
import type { TripData } from './everyday/Trip'
import type { WeatherData } from './everyday/Weather'
import type { FeedData } from './Feed'
import type { GlobeData } from './shared'
import type { KpiData } from './Kpi'
import type { ListData } from './List'
import type { ProgressData } from './Progress'

export const SAMPLE_LABEL = 'Sample data'

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function series(days: number, end: string, base: number, swing: number, seed: number): Point[] {
  const r = seeded(seed)
  return Array.from({ length: days }, (_, i) => {
    const weekday = new Date(`${addDays(end, i - days + 1)}T12:00:00Z`).getUTCDay()
    const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1
    return { date: addDays(end, i - days + 1), value: Math.round((base + (r() - 0.4) * swing + i * (swing / days) * 0.6) * weekend) }
  })
}

export interface SampleData {
  today: string
  nowPlaying: NowPlayingData
  weather: WeatherData
  rings: RingsData
  trip: TripData
  lights: LightsData
  sleep: SleepData
  kpis: Record<'steps' | 'heart' | 'pages' | 'saved', KpiData>
  steps: ChartData
  reading: ChartData
  songs: ListData
  goals: ProgressData
  calendar: CalendarData
  feed: FeedData
  globe: GlobeData
}

export function sampleData(today = '2026-11-16'): SampleData {
  const steps = series(30, today, 7600, 3800, 7)
  const before = series(30, addDays(today, -30), 6800, 3400, 11)
  const pages = series(14, today, 26, 24, 3)
  return {
    today,
    nowPlaying: {
      at: 74,
      tracks: [
        { id: 'a', title: 'Slow Tide', artist: 'Paper Lanterns', seconds: 214 },
        { id: 'b', title: 'Glass Garden', artist: 'Juno Vale', seconds: 187 },
        { id: 'c', title: 'Night Ferry', artist: 'The Low Hills', seconds: 256 },
      ],
    },
    weather: {
      place: 'Lisbon',
      now: 72,
      high: 75,
      low: 58,
      summary: 'Sunny, light breeze',
      hours: [{ label: '9 AM', temp: 63 }, { label: '11', temp: 69 }, { label: '1 PM', temp: 74 }, { label: '3', temp: 75 }, { label: '5', temp: 71 }, { label: '7', temp: 64 }],
    },
    rings: { rings: [{ label: 'Move', value: 486, target: 600, unit: 'cal' }, { label: 'Train', value: 34, target: 40, unit: 'min' }, { label: 'Stand', value: 8, target: 12, unit: 'hr' }] },
    trip: { place: 'Lofoten, Norway', dates: 'Nov 28 to Dec 5', days: 12, people: ['Ana', 'Theo', 'Mia'] },
    lights: { brightness: 70, rooms: [{ id: 'living', name: 'Living room', on: true }, { id: 'kitchen', name: 'Kitchen', on: false }, { id: 'desk', name: 'Desk', on: true }, { id: 'porch', name: 'Porch', on: false }] },
    sleep: {
      from: '10:48 PM',
      to: '6:52 AM',
      stages: [['awake', 8], ['light', 34], ['deep', 62], ['light', 28], ['dream', 24], ['light', 46], ['deep', 44], ['light', 30], ['dream', 38], ['awake', 6], ['light', 52], ['dream', 46], ['light', 38], ['dream', 24], ['awake', 4]].map(([stage, minutes]) => ({ stage, minutes }) as SleepData['stages'][number]),
    },
    kpis: {
      steps: { label: 'Steps today', value: 8412, detail: '+12% vs last week', tone: 'positive', series: steps.slice(-14).map((p) => p.value), progress: 84 },
      heart: { label: 'Resting heart rate', value: 58, detail: 'Down 3 this month', tone: 'positive', series: [63, 62, 62, 61, 62, 60, 60, 59, 60, 58], progress: 58 },
      pages: { label: 'Pages this week', value: 212, detail: '38 left in this book', series: pages.map((p) => p.value), progress: 85 },
      saved: { label: 'Saved for Norway', value: 1840, format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, detail: '$360 to go', tone: 'positive', series: [900, 1040, 1180, 1320, 1500, 1640, 1840], progress: 84 },
    },
    steps: { label: 'Steps, last 30 days', points: steps, compare: before, range: '30 days' },
    reading: { label: 'pages in two weeks', points: pages, range: '14 days' },
    songs: {
      items: [
        { id: 'a', title: 'Slow Tide', meta: 'Paper Lanterns', value: 41 },
        { id: 'b', title: 'Glass Garden', meta: 'Juno Vale', value: 33 },
        { id: 'c', title: 'Night Ferry', meta: 'The Low Hills', value: 27 },
        { id: 'd', title: 'Marigold', meta: 'Sunday Static', value: 19 },
        { id: 'e', title: 'Half Moon', meta: 'Juno Vale', value: 14 },
        { id: 'f', title: 'Overpass', meta: 'Kite Season', value: 9 },
      ],
    },
    goals: {
      items: [
        { label: 'Learn piano', value: 18, target: 30, detail: '12 lessons left' },
        { label: 'Run 100 mi', value: 72, target: 100, detail: 'on pace' },
        { label: 'Read 24', value: 21, target: 24, detail: '3 books left' },
      ],
    },
    calendar: {
      today,
      days: Array.from({ length: 7 }, (_, i) => {
        const date = addDays(today, i)
        const sets = [
          [{ id: 'a', time: '08:00', end: '09:00', title: 'Morning run', tone: 'positive' as const }, { id: 'b', time: '12:30', end: '13:30', title: 'Lunch with Ana' }, { id: 'c', time: '18:00', end: '19:00', title: 'Piano lesson', tone: 'warning' as const }],
          [{ id: 'd', time: '10:00', end: '11:30', title: 'Farmers market' }, { id: 'd2', time: '17:30', end: '18:30', title: 'Climbing' }],
          [{ id: 'e', time: '08:00', end: '09:00', title: 'Yoga', tone: 'positive' as const }, { id: 'f', time: '15:00', end: '16:00', title: 'Haircut' }],
          [{ id: 'f2', time: '19:00', end: '21:00', title: 'Dinner at Theo\'s' }],
          [{ id: 'g', time: '11:00', end: '12:00', title: 'Pack for Norway' }, { id: 'h', time: 'All day', title: 'Mia\'s birthday' }],
          [{ id: 'h2', time: '09:00', end: '12:00', title: 'Coast hike', tone: 'positive' as const }],
          [{ id: 'i', time: '18:00', end: '20:00', title: 'Movie night' }],
        ]
        return { date, events: sets[i] }
      }),
    },
    feed: {
      items: [
        { id: '1', at: '9:41', title: 'Package delivered', detail: 'Front porch', status: 'ok' },
        { id: '2', at: '9:12', title: 'Laundry is done', detail: 'Dryer, 52 min', status: 'info' },
        { id: '3', at: '8:55', title: 'Low battery', detail: 'Back door sensor, 12%', status: 'warn' },
        { id: '4', at: '7:30', title: 'Coffee is ready', detail: 'Kitchen', status: 'ok' },
        { id: '5', at: '6:58', title: 'Heat turned up to 70°', detail: 'Morning schedule', status: 'info' },
      ],
    },
    globe: {
      label: 'Days away, by city',
      home: { label: 'Lisbon', lat: 38.72, lon: -9.14 },
      places: [
        { label: 'Tokyo', lat: 35.68, lon: 139.69, value: 14 },
        { label: 'Mexico City', lat: 19.43, lon: -99.13, value: 11 },
        { label: 'Nairobi', lat: -1.29, lon: 36.82, value: 10 },
        { label: 'Copenhagen', lat: 55.68, lon: 12.57, value: 7 },
        { label: 'Marrakesh', lat: 31.63, lon: -7.99, value: 6 },
        { label: 'New York', lat: 40.71, lon: -74.01, value: 5 },
        { label: 'Reykjavik', lat: 64.15, lon: -21.94, value: 4 },
      ],
    },
  }
}
