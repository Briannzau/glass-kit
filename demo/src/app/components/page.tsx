import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ComponentType } from 'react'
import ExampleCard from '@/components/ExampleCard'
import Shell from '@/components/Shell'
import BarChart from '@/examples/bar-chart'
import Buttons from '@/examples/buttons'
import Calendar from '@/examples/calendar'
import Controls from '@/examples/controls'
import Dashboard from '@/examples/dashboard'
import GlassPanel from '@/examples/glass-panel'
import KeyNumbers from '@/examples/key-numbers'
import LiveBackground from '@/examples/live-background'
import Logo from '@/examples/logo'
import MenuAndSheet from '@/examples/menu-and-sheet'
import Progress from '@/examples/progress'
import Spotlight from '@/examples/spotlight'
import TrendChart from '@/examples/trend-chart'

const EXAMPLES: Array<{ id: string; title: string; hint: string; Example: ComponentType; wide?: boolean }> = [
  { id: 'live-background', title: 'Live background', hint: 'Any of the nine 3D scenes, on its own. Needs only React.', Example: LiveBackground, wide: true },
  { id: 'dashboard', title: 'Dashboard people can rearrange', hint: 'Drag, resize and add tiles. The layout is saved.', Example: Dashboard, wide: true },
  { id: 'key-numbers', title: 'Key numbers', hint: 'Three to five numbers in one panel.', Example: KeyNumbers, wide: true },
  { id: 'glass-panel', title: 'Glass panel', hint: 'The building block. Digits roll when the value changes.', Example: GlassPanel },
  { id: 'spotlight', title: 'Spotlight card', hint: 'Lifts and lights up under the pointer.', Example: Spotlight },
  { id: 'trend-chart', title: 'Trend chart', hint: 'Lines or areas, with a tooltip and a table for screen readers.', Example: TrendChart },
  { id: 'bar-chart', title: 'Bar chart', hint: 'Turns sideways when labels are long.', Example: BarChart },
  { id: 'progress', title: 'Gauge and meters', hint: 'How far along something is.', Example: Progress },
  { id: 'calendar', title: 'Calendar by the hour', hint: 'Overlapping events sit side by side.', Example: Calendar },
  { id: 'controls', title: 'Switch, choices and slider', hint: 'Keyboard friendly, sized for thumbs on phones.', Example: Controls },
  { id: 'buttons', title: 'Buttons and badges', hint: 'Colors come from the theme.', Example: Buttons },
  { id: 'menu-and-sheet', title: 'Menu and sheet', hint: 'Glass that floats over the page.', Example: MenuAndSheet },
  { id: 'logo', title: 'Glass logo', hint: 'Two letters in your theme. Use your own initials.', Example: Logo },
]

// Read when the site is built, so the code shown is the file that is running.
const source = (id: string) => readFileSync(join(process.cwd(), 'src/examples', `${id}.tsx`), 'utf8').trim()

export default function Components() {
  return (
    <Shell title="Components" subtitle="Everything here is live. Copy the code and it works the same in your app.">
      <div className="grid grid-cols-1 items-start gap-x-[var(--gap)] gap-y-6 lg:grid-cols-2">
        {EXAMPLES.map(({ id, title, hint, Example, wide }) => (
          <div key={id} className={wide ? 'min-w-0 lg:col-span-2' : 'min-w-0'}>
            <ExampleCard id={id} title={title} hint={hint} code={source(id)}><Example /></ExampleCard>
          </div>
        ))}
      </div>
    </Shell>
  )
}
