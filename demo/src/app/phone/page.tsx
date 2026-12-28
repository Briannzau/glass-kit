import Shell from '@/components/Shell'

const FRAMES = [
  { src: '/', label: 'Overview' },
  { src: '/appearance', label: 'Appearance' },
]

// The real pages at 390 × 844 (iPhone 14/15/16 class), side by side.
export default function PhonePage() {
  return (
    <Shell title="Phone" subtitle="The same pages at 390 × 844. Tiles stack, controls are 44px, safe areas respected.">
      <div className="flex flex-wrap justify-center gap-[var(--gap)]">
        {FRAMES.map((f) => (
          <figure key={f.src} className="flex flex-col items-center gap-2">
            <div className="overflow-hidden rounded-[44px] border-[10px] border-black/80 shadow-2xl">
              <iframe src={f.src} title={`${f.label} at 390 pixels wide`} width={390} height={844} className="block bg-background" />
            </div>
            <figcaption className="glass px-4 py-1.5 text-[13px] font-medium">{f.label}</figcaption>
          </figure>
        ))}
      </div>
    </Shell>
  )
}
