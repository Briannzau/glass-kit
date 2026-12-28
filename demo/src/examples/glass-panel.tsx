import Num from '@/glass/components/motion/Num'
import WidgetCard from '@/glass/widgets/WidgetCard'

export default function Balance() {
  return (
    <WidgetCard title="Savings">
      <Num value={12480} format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} className="num text-3xl font-semibold" />
      <p className="mt-1 text-xs text-muted">$520 more than last month</p>
    </WidgetCard>
  )
}
