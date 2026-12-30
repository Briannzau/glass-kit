// The handful of icons the kit uses, inlined so there's no icon dependency.
// 24×24, stroke = currentColor, decorative by default (aria-hidden). Swap for lucide-react if you use it.
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function make(name: string, paths: React.ReactNode) {
  function Icon({ className = 'h-4 w-4', ...props }: IconProps) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className} {...props}>
        {paths}
      </svg>
    )
  }
  Icon.displayName = name
  return Icon
}

export const ChevronLeft = make('ChevronLeft', <path d="m15 18-6-6 6-6" />)
export const ChevronRight = make('ChevronRight', <path d="m9 18 6-6-6-6" />)
export const Expand = make('Expand', <><path d="M15 3h6v6" /><path d="M9 21H3v-6" /><path d="m21 3-7 7" /><path d="m3 21 7-7" /></>)
export const Shrink = make('Shrink', <><path d="M4 14h6v6" /><path d="M20 10h-6V4" /><path d="m14 10 7-7" /><path d="m3 21 7-7" /></>)
export const Check = make('Check', <path d="M20 6 9 17l-5-5" />)
export const X = make('X', <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>)
export const Plus = make('Plus', <><path d="M5 12h14" /><path d="M12 5v14" /></>)
export const Search = make('Search', <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>)
export const MoreHorizontal = make('MoreHorizontal', <><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></>)
export const GripVertical = make('GripVertical', <><circle cx="9" cy="5" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="19" r="1" /></>)
export const LayoutGrid = make('LayoutGrid', <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>)
export const RotateCcw = make('RotateCcw', <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></>)
export const Undo = make('Undo', <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>)
export const AlertTriangle = make('AlertTriangle', <><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>)
export const Copy = make('Copy', <><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>)
export const Upload = make('Upload', <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></>)
export const Link2 = make('Link2', <><path d="M9 17H7A5 5 0 0 1 7 7h2" /><path d="M15 7h2a5 5 0 1 1 0 10h-2" /><path d="M8 12h8" /></>)
export const Link2Off = make('Link2Off', <><path d="M9 17H7A5 5 0 0 1 7 7" /><path d="M15 7h2a5 5 0 0 1 4 8" /><path d="M8 12h4" /><path d="m2 2 20 20" /></>)
export const Wand2 = make('Wand2', <><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" /><path d="m14 7 3 3" /><path d="M5 6v4" /><path d="M19 14v4" /><path d="M10 2v2" /><path d="M7 8H3" /><path d="M21 16h-4" /><path d="M11 3H9" /></>)
export const Square = make('Square', <rect width="18" height="18" x="3" y="3" rx="2" />)
export const Droplets = make('Droplets', <><path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z" /><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97" /></>)
export const Type = make('Type', <><path d="M4 7V4h16v3" /><path d="M9 20h6" /><path d="M12 4v16" /></>)
export const Waves = make('Waves', <><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" /><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" /><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" /></>)
export const Image = make('Image', <><rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" /></>)
export const ArrowUpRight = make('ArrowUpRight', <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>)
export const Sun = make('Sun', <><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></>)
export const Moon = make('Moon', <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />)
export const Circle = make('Circle', <circle cx="12" cy="12" r="9" />)
export const Activity = make('Activity', <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />)
export const Play = make('Play', <path d="M7 4.5v15l12-7.5Z" fill="currentColor" />)
export const Pause = make('Pause', <><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></>)
export const SkipBack = make('SkipBack', <><path d="M19 5v14L8 12Z" fill="currentColor" /><path d="M5 5v14" /></>)
export const SkipForward = make('SkipForward', <><path d="M5 5v14l11-7Z" fill="currentColor" /><path d="M19 5v14" /></>)
export const Lamp = make('Lamp', <><path d="M8 3h8l4 9H4Z" /><path d="M12 12v9" /><path d="M8 21h8" /></>)
