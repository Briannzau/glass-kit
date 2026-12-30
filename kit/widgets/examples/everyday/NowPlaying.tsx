'use client'

// What's playing: cover, waveform you can scrub, play and skip.
import { useEffect, useState } from 'react'
import { Pause, Play, SkipBack, SkipForward } from '../../../components/icons'
import { cn } from '../../../lib/cn'
import type { WidgetProps } from '../../registry'
import WidgetCard, { Empty } from '../../WidgetCard'
import { define, type ExampleOptions } from '../shared'
import { Cover } from './art'

export interface Track {
  id: string
  title: string
  artist: string
  seconds: number
  // A cover image URL. Without one, a cover is drawn from the theme.
  image?: string
}

export interface NowPlayingData {
  tracks: Track[]
  // Seconds into the first track.
  at?: number
  playing?: boolean
}

const BARS = 44
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
// A steady, music-like shape per track.
const level = (track: number, i: number) => 0.22 + 0.78 * Math.abs(Math.sin(i * 0.55 + track * 1.7) * Math.cos(i * 0.19 + track) + 0.25 * Math.sin(i * 2.1))
const round = 'press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full'

function NowPlayingWidget({ instance, title, data, menu }: WidgetProps<NowPlayingData>) {
  const [index, setIndex] = useState(0)
  const [at, setAt] = useState(data.at ?? 0)
  const [playing, setPlaying] = useState(data.playing ?? true)
  const count = data.tracks.length
  const track = data.tracks[index % Math.max(1, count)]
  const skip = (by: number) => { setIndex((i) => (i + by + count) % count); setAt(0) }

  const length = track?.seconds ?? 0
  useEffect(() => {
    if (!playing || !length) return
    const id = setInterval(() => setAt((s) => (s + 1 >= length ? 0 : s + 1)), 1000)
    return () => clearInterval(id)
  }, [playing, length])

  if (!track) return <WidgetCard title={title} menu={menu}><Empty>Nothing playing</Empty></WidgetCard>
  const done = at / track.seconds
  const short = instance.rows < 1.6
  const small = instance.variant === 'compact' || short
  return (
    <WidgetCard title={title} menu={menu} bodyClassName="@container pt-0">
      <Cover seed={index} image={track.image} className="absolute inset-0 -z-10 h-full w-full scale-125 opacity-20 blur-3xl" />
      <div className={cn('flex h-full items-center gap-4', !short && '@max-xs:flex-col @max-xs:items-stretch')}>
        <Cover seed={index} image={track.image} className={cn('aspect-square shrink-0 rounded-[calc(var(--radius)*0.7)] shadow-lg', short ? 'h-full max-h-20 max-w-[30%] object-cover' : small ? 'h-20' : 'w-[38%] max-w-52 @max-xs:w-full @max-xs:max-w-none')} />
        <div className={cn('flex min-w-0 flex-1 flex-col justify-center', short ? 'gap-0.5' : 'gap-2')}>
          <div className="min-w-0">
            <p className={cn('truncate font-semibold tracking-tight', short ? 'text-sm' : 'text-lg')}>{track.title}</p>
            <p className="truncate text-[13px] text-muted">{track.artist}</p>
          </div>
          {!small && (
            <div className="relative rounded-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus-ring)]">
              <div aria-hidden className="flex h-11 items-center gap-[2px]">
                {Array.from({ length: BARS }, (_, i) => (
                  <span key={i} className="flex-1 rounded-full transition-colors" style={{ height: `${Math.min(100, Math.round(level(index, i) * 100))}%`, background: i / BARS <= done ? 'var(--accent-1)' : 'rgba(var(--text-rgb), 0.22)' }} />
                ))}
              </div>
              <input type="range" min={0} max={track.seconds} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Position in the song" aria-valuetext={`${clock(at)} of ${clock(track.seconds)}`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </div>
          )}
          <div className="flex items-center gap-1">
            <span className="num w-10 text-xs @max-sm:hidden text-muted">{clock(at)}</span>
            <span className="flex flex-1 items-center justify-center gap-1">
              <button type="button" aria-label="Previous song" onClick={() => skip(-1)} className={cn(round, 'hover:bg-surface-2')}><SkipBack /></button>
              <button type="button" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying((p) => !p)} className={cn(round, 'bg-foreground text-background')}>{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
              <button type="button" aria-label="Next song" onClick={() => skip(1)} className={cn(round, 'hover:bg-surface-2')}><SkipForward /></button>
            </span>
            <span className="num w-10 text-right text-xs @max-sm:hidden text-muted">{clock(track.seconds)}</span>
          </div>
        </div>
      </div>
    </WidgetCard>
  )
}

export const nowPlayingWidget = (opts: ExampleOptions<NowPlayingData>) =>
  define(opts, { description: 'The song on now, with a waveform to scrub.', category: 'Everyday', defaultSize: { cols: 5, rows: 2 }, variants: [{ id: 'cover', label: 'Big cover' }, { id: 'compact', label: 'Compact' }] }, NowPlayingWidget)
