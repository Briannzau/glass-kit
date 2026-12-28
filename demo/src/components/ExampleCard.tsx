'use client'

import { useState } from 'react'
import { Check, Copy } from '@/glass/components/icons'
import { Segmented } from '@/glass/components/theme/controls'

// One example: the title bar, then either the running component or the file it came from.
export default function ExampleCard({ id, title, hint, code, children }: { id: string; title: string; hint: string; code: string; children: React.ReactNode }) {
  const [view, setView] = useState<'preview' | 'code'>('preview')
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard blocked: show the code so it can be selected by hand.
      setView('code')
    }
  }
  return (
    <section id={id} aria-label={title} className="min-w-0 scroll-mt-4">
      <header className="glass mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 px-[var(--pad)] py-2">
        <div className="min-w-0 flex-1 basis-44">
          <h2 className="text-[13px] font-semibold">{title}</h2>
          <p className="text-xs text-muted">{hint}</p>
        </div>
        <Segmented label={`${title}: show`} value={view} onChange={setView} options={[{ value: 'preview', label: 'Preview' }, { value: 'code', label: 'Code' }]} />
        <button type="button" onClick={copy} className="btn-quiet press">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </header>
      {view === 'preview' ? children : (
        <pre tabIndex={0} aria-label={`${title} code`} className="glass max-h-[28rem] overflow-auto p-[var(--pad)] font-mono text-xs leading-relaxed"><code>{code}</code></pre>
      )}
    </section>
  )
}
