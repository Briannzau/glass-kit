'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from '@/glass/brand/Logo'
import { Moon, Sun } from '@/glass/components/icons'
import { useTheme } from '@/glass/components/theme/ThemeProvider'
import { cn } from '@/glass/lib/cn'
import { getTemplate } from '@/glass/theme/templates'
import { PageHeader } from '@/glass/viz/patterns'

const NAV = [
  { href: '/', label: 'Overview' },
  { href: '/dashboards', label: 'Charts' },
  { href: '/components', label: 'Components' },
  { href: '/appearance', label: 'Appearance' },
  { href: '/phone', label: 'Phone' },
]

// Every page has one name, used in the nav and as its title. The title sits on glass like everything else.
export default function Shell({ title, subtitle, children, actions }: { title?: string; subtitle?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  const path = usePathname()
  const { theme, setMode } = useTheme()
  const next = theme.mode === 'dark' ? 'light' : 'dark'
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] md:px-6">
      <header className="glass mb-[var(--gap)] flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
        <Link href="/" className="flex min-h-11 items-center rounded-md"><Logo name="Glass Kit" size={34} animated /></Link>
        <nav aria-label="Demo" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined} className={cn('press flex min-h-11 shrink-0 items-center rounded-full px-3 text-[13px] md:min-h-9', path === n.href ? 'text-white' : 'text-muted hover:bg-surface-2 hover:text-foreground')} style={path === n.href ? { background: 'var(--gradient-primary)' } : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-xs text-muted sm:inline">{getTemplate(theme.templateId)?.name ?? 'Custom'} · {theme.mode}</span>
          <a href="https://github.com/Briannzau/glass-kit" className="press flex min-h-11 items-center rounded-full px-3 text-[13px] text-muted hover:bg-surface-2 hover:text-foreground">GitHub</a>
          <button type="button" onClick={() => setMode(next)} aria-label={`Switch to ${next} mode`} className="press flex h-11 w-11 items-center justify-center rounded-full border border-border hover:bg-surface-2">
            {theme.mode === 'dark' ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      {title && <PageHeader title={title} subtitle={subtitle} actions={actions} />}
      <main>{children}</main>
    </div>
  )
}
