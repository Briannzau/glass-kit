'use client'

// The fourth built-in: a slow WebGL color mesh from @paper-design/shaders-react.
// Opt in with one import (needs the package, pinned exact):  import './glass/components/background/mesh'
import { lazy, Suspense } from 'react'
import { builtinBackgroundMeta } from '../../theme/background'
import { registerBackground, type BackgroundProps } from './registry'

const MeshBackground = lazy(() => import('./MeshBackground'))

export function Mesh({ theme, still }: BackgroundProps) {
  const t = theme.tokens
  return (
    <div className="absolute inset-0 opacity-70 [[data-mode=light]_&]:opacity-45">
      <Suspense fallback={null}>
        <MeshBackground colors={[t.background, t.accentPrimary, t.accentSecondary, t.accentTertiary]} paused={still} />
      </Suspense>
    </div>
  )
}

registerBackground('mesh-shader', Mesh, builtinBackgroundMeta('mesh-shader'))
