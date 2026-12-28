// Pictures drawn from the theme: album covers and a landscape. No image files, so they recolor with
// the theme and always load. Swap in a real photo by passing `image` to the widgets that use them.
import { useId } from 'react'

// An accent in shadow. --art-base is near black in dark mode and dusk blue in light mode, so pictures
// stay as bright as the page around them. Lightness is capped so white text holds 4.5:1 on any accent.
export const deep = (accent: string, amount = 45) => `oklch(from color-mix(in oklab, ${accent} ${amount}%, var(--art-base)) min(l, 0.53) c h)`

const ACCENT = ['var(--accent-1)', 'var(--accent-2)', 'var(--accent-3)']
const pick = (seed: number, i: number) => ACCENT[(seed + i) % 3]

// An album cover: three designs, colored from the accents by `seed`.
export function Cover({ seed = 0, image, className }: { seed?: number; image?: string; className?: string }) {
  const id = useId()
  const [a, b, c] = [pick(seed, 0), pick(seed, 1), pick(seed, 2)]
  if (image) return <div aria-hidden className={className} style={{ background: `center / cover url("${image}")` }} />
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={deep(b, 70)} />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${id}g)`} />
      {seed % 3 === 0 && (
        <>
          {[92, 74, 56, 38].map((r, i) => <circle key={r} cx="100" cy="112" r={r} fill={i % 2 ? c : deep(a, 40)} opacity={0.35 + i * 0.12} />)}
          <circle cx="100" cy="112" r="22" fill={`url(#${id}s)`} />
          <path d="M0 150 C40 128 70 170 110 150 S180 132 200 148 V200 H0Z" fill={deep(b, 35)} />
        </>
      )}
      {seed % 3 === 1 && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-10 ${40 + i * 17} C50 ${-10 + i * 20} 120 ${96 + i * 13} 210 ${20 + i * 18}`} fill="none" stroke={i % 2 ? c : '#fff'} strokeOpacity={0.25 + i * 0.07} strokeWidth={2 + i * 0.7} />)}
      {seed % 3 === 2 && (
        <>
          <circle cx="138" cy="66" r="34" fill={`url(#${id}s)`} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={18 + i * 34} y={150 - i * 26} width="24" height={70 + i * 26} rx="12" fill={i % 2 ? c : deep(a, 45)} opacity="0.85" />)}
        </>
      )}
    </svg>
  )
}

// A view: low sun, three ridges, still water. For trip cards and empty photo slots.
export function Landscape({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={deep('var(--accent-1)', 38)} />
          <stop offset="0.55" stopColor={deep('var(--accent-3)', 72)} />
          <stop offset="1" stopColor="color-mix(in oklab, var(--accent-2) 60%, #fff)" />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={deep('var(--accent-2)', 62)} />
          <stop offset="1" stopColor={deep('var(--accent-1)', 22)} />
        </linearGradient>
      </defs>
      <rect width="480" height="300" fill={`url(#${id}sky)`} />
      <circle cx="318" cy="142" r="120" fill={`url(#${id}glow)`} />
      <circle cx="318" cy="142" r="21" fill="#fff" />
      <path d="M0 172 L46 128 L84 158 L138 92 L182 146 L214 122 L262 170 L330 138 L382 166 L430 124 L480 160 V210 H0Z" fill={deep('var(--accent-3)', 48)} />
      <path d="M0 190 L60 148 L104 178 L160 136 L226 186 L300 168 L360 186 L420 152 L480 182 V215 H0Z" fill={deep('var(--accent-1)', 40)} />
      <rect y="200" width="480" height="100" fill={`url(#${id}sea)`} />
      {[206, 214, 224, 236, 250].map((y, i) => <rect key={y} x={318 - (12 + i * 9)} y={y} width={(12 + i * 9) * 2} height={2 + i * 0.5} rx="2" fill="#fff" opacity={0.55 - i * 0.09} />)}
      <path d="M0 236 C40 204 84 212 118 226 C150 240 190 250 210 300 H0Z" fill={deep('var(--accent-1)', 14)} />
      <g fill={deep('var(--accent-1)', 14)}>
        {[[18, 232, 40], [38, 226, 54], [62, 224, 46], [84, 226, 34]].map(([x, y, h]) => <path key={x} d={`M${x} ${y - h} L${x + 11} ${y + 8} H${x - 11}Z`} />)}
      </g>
    </svg>
  )
}
