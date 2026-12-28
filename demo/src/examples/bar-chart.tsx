import { BarChart } from '@/glass/viz/charts'
import { Panel } from '@/glass/viz/patterns'

const spending = [
  { label: 'Groceries', value: 412 },
  { label: 'Eating out', value: 268 },
  { label: 'Travel', value: 190 },
  { label: 'Music', value: 34 },
]

export default function Spending() {
  return (
    <Panel title="Groceries cost the most this month">
      <BarChart data={spending} format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} label="Spending by category this month" />
    </Panel>
  )
}
