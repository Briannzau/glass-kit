'use client'

import * as Radix from '@radix-ui/react-dialog'
import { cn } from '../../lib/cn'

export const Sheet = Radix.Root

const SIDES = {
  bottom: 'inset-x-0 bottom-0 rounded-t-[var(--radius)] border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]',
  // Full screen on phones, a 400px panel on the right from md up.
  right: 'inset-0 flex flex-col border-l md:left-auto md:w-[400px] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]',
}

export function SheetContent({ className, children, side = 'bottom', ...props }: React.ComponentProps<typeof Radix.Content> & { side?: keyof typeof SIDES }) {
  return (
    <Radix.Portal>
      <Radix.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
      <Radix.Content
        aria-describedby={undefined}
        className={cn('glass-sheet fixed z-50 border-border outline-none', SIDES[side], className)}
        {...props}
      >
        {children}
      </Radix.Content>
    </Radix.Portal>
  )
}

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof Radix.Title>) {
  return <Radix.Title className={cn('text-[13px] font-semibold', className)} {...props} />
}
