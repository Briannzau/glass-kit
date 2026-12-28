import Badge from '@/glass/components/ui/Badge'
import Button from '@/glass/components/ui/Button'
import { Panel } from '@/glass/viz/patterns'

export default function Buttons() {
  return (
    <Panel bodyClassName="flex flex-wrap items-center gap-2">
      <Button>Save</Button>
      <Button variant="secondary">Preview</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete</Button>
      <Button loading>Saving</Button>
      <Badge variant="success">Live</Badge>
      <Badge variant="warning">Due soon</Badge>
    </Panel>
  )
}
