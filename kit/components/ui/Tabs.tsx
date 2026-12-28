'use client'

import * as Radix from '@radix-ui/react-tabs'
import { cn } from '../../lib/cn'

export const Tabs = Radix.Root
export const TabsContent = Radix.Content

export function TabsList({ className, ...props }: React.ComponentProps<typeof Radix.List>) {
  return <Radix.List className={cn('flex gap-4 border-b border-border', className)} {...props} />
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof Radix.Trigger>) {
  return (
    <Radix.Trigger
      className={cn('-mb-px h-8 cursor-pointer border-b border-transparent text-xs font-medium text-muted data-[state=active]:border-foreground data-[state=active]:text-foreground', className)}
      {...props}
    />
  )
}
