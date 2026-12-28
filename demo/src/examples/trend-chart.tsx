import { TrendChart } from '@/glass/viz/charts'
import { Panel } from '@/glass/viz/patterns'

const days = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']
const series = [
  { name: 'Running', points: [3, 5, 0, 6, 4, 9, 7].map((y, i) => ({ x: days[i], y })) },
  { name: 'Cycling', points: [12, 8, 14, 10, 16, 21, 18].map((y, i) => ({ x: days[i], y })) },
]

export default function Distance() {
  return (
    <Panel title="Miles this week">
      <TrendChart series={series} height={220} label="Miles run and cycled each day this week" />
    </Panel>
  )
}
