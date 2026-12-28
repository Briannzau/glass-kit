// The example widgets on sample data. A real project registers the same factories with its own
// data hooks instead, e.g. registerWidget(kpiWidget({ id: 'orders', title: 'Orders', useData: useOrdersKpi })).
import { instance, type WidgetInstance } from '../layout'
import { widgets, type WidgetRegistry } from '../registry'
import { calendarWidget } from './Calendar'
import { chartWidget } from './Chart'
import { lightsWidget } from './everyday/Lights'
import { nowPlayingWidget } from './everyday/NowPlaying'
import { ringsWidget } from './everyday/Rings'
import { sleepWidget } from './everyday/Sleep'
import { tripWidget } from './everyday/Trip'
import { weatherWidget } from './everyday/Weather'
import { feedWidget } from './Feed'
import { kpiWidget } from './Kpi'
import { listWidget } from './List'
import { progressWidget } from './Progress'
import { sampleData, type SampleData } from './sample-data'

export { calendarWidget, chartWidget, feedWidget, kpiWidget, lightsWidget, listWidget, nowPlayingWidget, progressWidget, ringsWidget, sampleData, sleepWidget, tripWidget, weatherWidget }
export type { SampleData }

export function registerExamples(registry: WidgetRegistry = widgets, data: SampleData = sampleData()) {
  const r = registry
  r.register(nowPlayingWidget({ id: 'now-playing', title: 'Now playing', data: data.nowPlaying, memberSafe: true }))
  r.register(weatherWidget({ id: 'weather', title: 'Weather', data: data.weather, memberSafe: true }))
  r.register(ringsWidget({ id: 'rings', title: 'Activity', data: data.rings }))
  r.register(tripWidget({ id: 'trip', title: 'Next trip', data: data.trip }))
  r.register(lightsWidget({ id: 'lights', title: 'Lights', data: data.lights }))
  r.register(sleepWidget({ id: 'sleep', title: 'Last night', data: data.sleep }))
  r.register(kpiWidget({ id: 'kpi-steps', title: 'Steps today', data: data.kpis.steps, memberSafe: true }))
  r.register(kpiWidget({ id: 'kpi-heart', title: 'Resting heart rate', data: data.kpis.heart }))
  r.register(kpiWidget({ id: 'kpi-pages', title: 'Pages this week', data: data.kpis.pages, memberSafe: true, defaultVariant: 'card-progress' }))
  r.register(kpiWidget({ id: 'kpi-saved', title: 'Saved', data: data.kpis.saved, defaultVariant: 'gradient-hero' }))
  r.register(chartWidget({ id: 'steps', title: 'Steps', data: data.steps, memberSafe: true }))
  r.register(chartWidget({ id: 'reading', title: 'Reading', data: data.reading, defaultVariant: 'bars' }))
  r.register(listWidget({ id: 'top-songs', title: 'Most played', data: data.songs, defaultVariant: 'ranked', memberSafe: true }))
  r.register(progressWidget({ id: 'goals', title: 'Goals this year', data: data.goals }))
  r.register(calendarWidget({ id: 'week', title: 'This week', data: data.calendar }))
  r.register(feedWidget({ id: 'home-feed', title: 'At home', data: data.feed, memberSafe: true }))
}

// A dashboard that shows them off (the demo adds the globe, see globe/Globe.tsx).
export const EXAMPLE_LAYOUT: WidgetInstance[] = [
  instance('now-playing', 'now-playing', 'cover', 5, 2),
  instance('weather', 'weather', 'day', 4, 2),
  instance('rings', 'rings', 'rings', 3, 2),
  instance('trip', 'trip', 'photo', 4, 2),
  instance('sleep', 'sleep', 'stages', 4, 2),
  instance('lights', 'lights', 'rooms', 4, 2),
  instance('kpi-steps', 'kpi-steps', 'card-sparkline', 3, 1),
  instance('kpi-heart', 'kpi-heart', 'card-sparkline', 3, 1),
  instance('kpi-pages', 'kpi-pages', 'card-progress', 3, 1),
  instance('kpi-saved', 'kpi-saved', 'gradient-hero', 3, 1),
  instance('week', 'week', 'week', 8, 3),
  instance('top-songs', 'top-songs', 'ranked', 4, 3),
  instance('goals', 'goals', 'rings', 4, 2),
  instance('reading', 'reading', 'bars', 4, 2),
  instance('home-feed', 'home-feed', 'timeline', 4, 2),
]
