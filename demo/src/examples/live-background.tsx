import LiveBackground from '@/glass/components/background/scenes/LiveBackground'

// Needs only React: no provider, no stylesheet. Copy just this part with `glass-kit add backgrounds`.
export default function Hero() {
  return (
    <section style={{ position: 'relative', height: 320 }}>
      <LiveBackground scene="waves" colors={['#a3e635', '#facc15']} background="#050705" />
    </section>
  )
}
