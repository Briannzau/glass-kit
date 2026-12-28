import { KpiStrip } from '@/glass/viz/patterns'

const items = [
  { label: 'Plants watered', value: 42, previous: 36, deltaLabel: 'vs last week' },
  { label: 'Average sleep', value: 7.4, previous: 6.9, deltaLabel: 'vs last week', format: { maximumFractionDigits: 1 } },
  { label: 'Pages read', value: 218, trend: [20, 34, 28, 41, 30, 38, 27] },
]

export default function KeyNumbers() {
  return <KpiStrip items={items} />
}
