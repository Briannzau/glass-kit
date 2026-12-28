'use client'

import Button from '@/glass/components/ui/Button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/glass/components/ui/DropdownMenu'
import { Sheet, SheetContent, SheetTitle } from '@/glass/components/ui/Sheet'
import { Panel } from '@/glass/viz/patterns'
import { useState } from 'react'

export default function Overlays() {
  const [open, setOpen] = useState(false)
  return (
    <Panel bodyClassName="flex flex-wrap gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="secondary">Open menu</Button></DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
          <DropdownMenuItem>Share</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="secondary" onClick={() => setOpen(true)}>Open sheet</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="p-5">
          <SheetTitle>Details</SheetTitle>
          <p className="mt-2 text-[13px] text-muted">Full screen on phones, a side panel everywhere else.</p>
          <Button className="mt-4 self-start" onClick={() => setOpen(false)}>Done</Button>
        </SheetContent>
      </Sheet>
    </Panel>
  )
}
