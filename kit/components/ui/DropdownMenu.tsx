'use client'

import * as Radix from '@radix-ui/react-dropdown-menu'
import { cn } from '../../lib/cn'

export const DropdownMenu = Radix.Root
export const DropdownMenuTrigger = Radix.Trigger

export function DropdownMenuContent({ className, ...props }: React.ComponentProps<typeof Radix.Content>) {
  return (
    <Radix.Portal>
      <Radix.Content
        sideOffset={4}
        className={cn('glass-sheet z-50 min-w-36 rounded-[var(--radius)] border p-1', className)}
        {...props}
      />
    </Radix.Portal>
  )
}

export function DropdownMenuItem({ className, ...props }: React.ComponentProps<typeof Radix.Item>) {
  return (
    <Radix.Item
      className={cn('flex h-8 cursor-pointer items-center gap-2 rounded px-2 text-[13px] outline-none data-[highlighted]:bg-surface-2', className)}
      {...props}
    />
  )
}

export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof Radix.Label>) {
  return <Radix.Label className={cn('max-w-56 truncate px-2 py-1 text-xs text-muted', className)} {...props} />
}
