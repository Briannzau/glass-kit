import { TimeGrid } from '@/glass/viz/calendar'
import { Panel } from '@/glass/viz/patterns'

const events = [
  { id: '1', date: '2026-12-21', time: '09:00', end: '10:00', title: 'Yoga' },
  { id: '2', date: '2026-12-21', time: '12:30', end: '13:30', title: 'Lunch with Sam' },
  { id: '3', date: '2026-12-22', time: '10:00', end: '12:00', title: 'Pottery class' },
  { id: '4', date: '2026-12-22', time: '11:00', end: '11:30', title: 'Call the vet' },
]

export default function Days() {
  return (
    <Panel title="Two days">
      <TimeGrid days={['2026-12-21', '2026-12-22']} events={events} startHour={8} endHour={14} hourHeight={36} />
    </Panel>
  )
}
