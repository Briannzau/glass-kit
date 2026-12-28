import Logo from '@/glass/brand/Logo'
import { Panel } from '@/glass/viz/patterns'

// Each letter is one SVG line drawn 11 units thick on a 64 grid. The first keeps to x 6-38, the second to x 43-58.
const LM = ['M12 16V48H31', 'M44 48V16L51 32L58 16V48'] as const

export default function Brand() {
  return (
    <Panel bodyClassName="flex flex-wrap items-center gap-8">
      <Logo name="Glass Kit" size={56} />
      <Logo name="Lemon" letters={LM} size={56} />
    </Panel>
  )
}
