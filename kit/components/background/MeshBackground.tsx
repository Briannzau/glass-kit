'use client'

// Wrapper around @paper-design/shaders-react (pinned to an exact 0.0.x version: it breaks between patches).
// Loaded lazily (React.lazy in ./mesh.tsx), only when a theme picks the mesh background.
import { MeshGradient } from '@paper-design/shaders-react'

export default function MeshBackground({ colors, paused }: { colors: string[]; paused: boolean }) {
  return <MeshGradient colors={colors} distortion={0.8} swirl={0.35} speed={paused ? 0 : 0.25} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
