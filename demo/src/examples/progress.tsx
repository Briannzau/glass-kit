import { Gauge, Meter } from '@/glass/viz/charts'
import { Panel } from '@/glass/viz/patterns'

export default function Goals() {
  return (
    <Panel title="Goals" bodyClassName="grid items-center gap-6 sm:grid-cols-2">
      <Gauge value={68} max={100} label="Miles to 100" caption="32 to go" />
      <div className="space-y-4">
        <Meter value={18} max={24} label="Books" goodWhen="up" />
        <Meter value={3} max={5} label="Workouts this week" goodWhen="up" />
      </div>
    </Panel>
  )
}
