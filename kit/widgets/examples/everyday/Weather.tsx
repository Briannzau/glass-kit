'use client'

// The sky right now, painted in the theme's colors, with the day's temperatures along the bottom.
import { cn } from '../../../lib/cn'
import { useMotionOff } from '../../../components/theme/ThemeProvider'
import type { WidgetProps } from '../../registry'
import WidgetCard from '../../WidgetCard'
import { define, type ExampleOptions } from '../shared'
import { deep } from './art'

export interface WeatherData {
  place: string
  now: number
  high: number
  low: number
  // Shown as is: "Clear until 7".
  summary: string
  // Six to eight steps across the day.
  hours: Array<{ label: string; temp: number }>
}


function WeatherWidget({ instance, title, data, menu }: WidgetProps<WeatherData>) {
  const off = useMotionOff()
  // Too short for the day ahead: just now.
  const short = instance.rows < 1.75
  const night = instance.variant === 'night'
  const temps = data.hours.map((h) => h.temp)
  const [min, max] = [Math.min(...temps), Math.max(...temps)]
  const W = 280
  const pts = data.hours.map((h, i) => [((i + 0.5) / data.hours.length) * W, 40 - ((h.temp - min) / (max - min || 1)) * 30] as const)
  const line = pts.map(([x, y], i) => (i ? `S${x - 18} ${y} ${x} ${y}` : `M${x} ${y}`)).join(' ')
  return (
    <WidgetCard bare title={<span className="font-medium">{data.place}</span>} menu={menu} className="max-md:min-h-72 text-white [&_header_button]:text-white" bodyClassName="flex flex-col pt-0">
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden" style={{ background: night ? `linear-gradient(170deg, var(--art-base), ${deep('var(--accent-1)', 40)})` : `linear-gradient(170deg, ${deep('var(--accent-2)', 42)} 10%, ${deep('var(--accent-1)', 62)} 100%)` }}>
        <div className={cn('absolute rounded-full', night ? 'top-6 right-8 h-14 w-14 shadow-[0_0_50px_rgb(255_255_255/0.45)]' : 'top-8 right-8 h-24 w-24 shadow-[0_0_90px_36px_rgb(255_255_255/0.32)]')} style={{ background: night ? 'radial-gradient(circle at 35% 35%, #fff, #c9cfe6)' : 'radial-gradient(circle at 38% 34%, #fff, color-mix(in oklab, var(--art-warm) 75%, #fff))' }} />
        {night && Array.from({ length: 26 }, (_, i) => <span key={i} className="absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 62}%`, opacity: 0.3 + ((i * 7) % 6) / 10 }} />)}
        {[[52, 84, 1.25, 0.9, 46], [8, 44, 0.7, 0.55, 64]].map(([right, top, s, o, d], i) => (
          <svg key={i} viewBox="0 0 100 42" className="absolute w-28" style={{ right, top, opacity: night ? o * 0.4 : o, scale: s, animation: off ? undefined : `glass-cloud ${d}s ease-in-out infinite alternate` }}><g fill="#fff"><circle cx="24" cy="29" r="13" /><circle cx="46" cy="20" r="18" /><circle cx="72" cy="27" r="14" /><rect x="11" y="24" width="75" height="18" rx="9" /></g></svg>
        ))}
      </div>
      <p className="sr-only">{title}</p>
      <p className={cn('num leading-none font-semibold tracking-tighter', short ? 'text-4xl' : 'text-6xl')}>{data.now}°</p>
      <p className="mt-2 text-[13px] font-medium">{data.summary}</p>
      <p className="num text-xs text-white/85">High {data.high}° · Low {data.low}°</p>
      {!short && <div className="mt-auto pt-3">
        <svg viewBox={`0 0 ${W} 48`} preserveAspectRatio="none" className="h-12 w-full overflow-visible" role="img" aria-label={`Temperatures today: ${data.hours.map((h) => `${h.label} ${h.temp}°`).join(', ')}`}>
          <path d={`${line} V48 H${pts[0][0]}Z`} fill="#fff" opacity="0.14" />
          <path d={line} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul aria-hidden className="mt-1 flex">
          {data.hours.map((h) => (
            <li key={h.label} className="flex-1 text-center">
              <span className="num block text-[13px] font-semibold">{h.temp}°</span>
              <span className="block text-[11px] text-white/85">{h.label}</span>
            </li>
          ))}
        </ul>
      </div>}
    </WidgetCard>
  )
}

export const weatherWidget = (opts: ExampleOptions<WeatherData>) =>
  define(opts, { description: 'The sky now and the day ahead.', category: 'Everyday', defaultSize: { cols: 4, rows: 2 }, variants: [{ id: 'day', label: 'Day' }, { id: 'night', label: 'Night' }] }, WeatherWidget)
