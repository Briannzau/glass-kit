'use client'

import { useState } from 'react'
import { Row, Segmented, Slider } from '@/glass/components/theme/controls'
import Switch from '@/glass/components/ui/Switch'
import { Panel } from '@/glass/viz/patterns'

export default function Controls() {
  const [on, setOn] = useState(true)
  const [size, setSize] = useState<'s' | 'm' | 'l'>('m')
  const [level, setLevel] = useState(60)
  return (
    <Panel title="Lamp" bodyClassName="space-y-4">
      <Row label="On at sunset"><Switch checked={on} onChange={setOn} label="On at sunset" /></Row>
      <Segmented label="Size" value={size} onChange={setSize} options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }]} />
      <Slider label="Brightness" value={level} min={0} max={100} format={(v) => `${v}%`} onChange={setLevel} />
    </Panel>
  )
}
