import Spotlight from '@/glass/components/motion/Spotlight'

export default function Card() {
  return (
    <Spotlight className="p-6">
      <h3 className="text-lg font-semibold">Move your pointer over me</h3>
      <p className="mt-1 text-[13px] text-muted">The card lifts and a soft light follows along.</p>
    </Spotlight>
  )
}
