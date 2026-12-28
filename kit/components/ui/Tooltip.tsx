'use client'

import * as Radix from '@radix-ui/react-tooltip'

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Radix.Provider delayDuration={200}>
      <Radix.Root>
        <Radix.Trigger asChild>{children}</Radix.Trigger>
        <Radix.Portal>
          <Radix.Content side="right" sideOffset={6} className="glass-sheet z-50 rounded border px-2 py-1 text-xs">
            {label}
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>
    </Radix.Provider>
  )
}
