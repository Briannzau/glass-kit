import { cn } from '../../lib/cn'

export function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full border-collapse text-[13px]', className)} {...props} />
    </div>
  )
}

export function Th({ className, numeric, ...props }: React.ComponentProps<'th'> & { numeric?: boolean }) {
  return (
    <th
      scope="col"
      className={cn('h-8 border-b border-border px-2 text-xs font-medium whitespace-nowrap text-muted first:pl-0 last:pr-0', numeric ? 'text-right' : 'text-left', className)}
      {...props}
    />
  )
}

export function Td({ className, numeric, ...props }: React.ComponentProps<'td'> & { numeric?: boolean }) {
  return (
    <td
      className={cn('h-9 border-b border-border px-2 first:pl-0 last:pr-0', numeric && 'num text-right whitespace-nowrap', className)}
      {...props}
    />
  )
}
