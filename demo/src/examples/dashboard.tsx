'use client'

import { nowPlayingWidget } from '@/glass/widgets/examples/everyday/NowPlaying'
import { weatherWidget } from '@/glass/widgets/examples/everyday/Weather'
import { sampleData } from '@/glass/widgets/examples/sample-data'
import { instance } from '@/glass/widgets/layout'
import { createWidgetRegistry } from '@/glass/widgets/registry'
import WidgetGrid from '@/glass/widgets/WidgetGrid'

const data = sampleData()
const registry = createWidgetRegistry()
registry.register(nowPlayingWidget({ id: 'music', title: 'Now playing', data: data.nowPlaying }))
// Live data: pass useData (any hook) in place of data, and return undefined while it loads.
registry.register(weatherWidget({ id: 'weather', title: 'Weather', data: data.weather }))

const layout = [instance('music', 'music', 'cover', 6, 2), instance('weather', 'weather', 'today', 6, 2)]

export default function Dashboard() {
  return <WidgetGrid registry={registry} defaultLayout={layout} storageKey="my-dashboard" label="My dashboard" />
}
