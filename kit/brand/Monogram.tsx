import { useId, type ReactNode } from 'react'

// Two letters cut from colored glass, the second overlapping the first. Pure SVG with no theme hooks,
// so it also works in icons, emails and anything rendered on a server.
//
// Letters are centerlines on a 64 grid, drawn 11 units thick. G and K ship with the kit; pass your
// own pair of paths as `letters` (keep the first inside x 1-36 and the second inside x 31-63, so they read as the same size).
export const GK = ['M27 21.2A12 16 0 1 0 30 34H21.6', 'M37 16V48M57.4 16L38 34M45 27.6L57.4 48'] as const

const THICK = 11
const AREA = { x: -4, y: 0, width: 72, height: 64 }

export interface MonogramProps {
  size?: number
  letters?: readonly [string, string]
  // Left, middle and right of the sweep. Any CSS color, so theme variables work.
  colors?: readonly [string, string, string]
  // One flat color and no light effects, for one-color themes and print.
  flat?: boolean
  label?: string
  className?: string
  children?: ReactNode
}

export default function Monogram({ size = 28, letters = GK, colors = ['var(--accent-1)', 'var(--accent-2)', 'var(--accent-3)'], flat = false, label = 'Logo', className, children }: MonogramProps) {
  const id = useId().replace(/[^\w-]/g, '')
  const sweeps = [[colors[0], colors[1], 2, 36], [colors[1], colors[2], 32, 62]] as const
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round" overflow="visible" className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {!flat && (
        <defs>
          <linearGradient id={`${id}rim`} x1="0" y1="10" x2="0" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.6" />
          </linearGradient>
          <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.9" /></filter>
          {letters.map((d, i) => (
            <g key={d}>
              <linearGradient id={`${id}ink${i}`} x1={sweeps[i][2]} y1="10" x2={sweeps[i][3]} y2="54" gradientUnits="userSpaceOnUse">
                <stop offset="0" style={{ stopColor: sweeps[i][0] }} />
                <stop offset="1" style={{ stopColor: sweeps[i][1] }} />
              </linearGradient>
              {/* The outline of the letter, a hair wide: where the edge of the glass catches light. */}
              <mask id={`${id}edge${i}`} maskUnits="userSpaceOnUse" {...AREA}>
                <path d={d} stroke="#fff" strokeWidth={THICK} />
                <path d={d} stroke="#000" strokeWidth={THICK - 1.7} />
              </mask>
              <mask id={`${id}body${i}`} maskUnits="userSpaceOnUse" {...AREA}><path d={d} stroke="#fff" strokeWidth={THICK - 1.7} /></mask>
            </g>
          ))}
        </defs>
      )}
      {letters.map((d, i) =>
        flat ? (
          <path key={d} d={d} style={{ stroke: colors[0] }} strokeWidth={THICK} opacity={i ? 0.7 : 1} />
        ) : (
          <g key={d}>
            <path d={d} stroke={`url(#${id}ink${i})`} strokeWidth={THICK} opacity={i ? 0.78 : 0.9} />
            <g mask={`url(#${id}body${i})`}>
              <path d={d} stroke="#fff" strokeWidth="2" opacity="0.6" transform="translate(-2.6 -2.8)" filter={`url(#${id}soft)`} />
            </g>
            <rect {...AREA} fill={`url(#${id}rim)`} mask={`url(#${id}edge${i})`} />
          </g>
        )
      )}
      {children}
    </svg>
  )
}
