import type { ZoneKey } from '../data/site'

/** 64x64 paths, shared by the page (SVG) and the saved ticket (canvas). Filled, even-odd. */
const ring = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`

export const ICONS: Record<ZoneKey, string[]> = {
  games: [`M18 17H46A15 15 0 0 1 46 47H18A15 15 0 0 1 18 17ZM16 25V30H11V35H16V40H21V35H26V30H21V25Z${ring(43, 27, 3.8)}${ring(50, 36, 3.8)}`],
  crafts: [ring(32, 20, 17) + ring(32, 20, 11.5), ring(20, 40, 19) + ring(20, 40, 13), ring(44, 40, 19) + ring(44, 40, 13)],
  food: [ring(20, 22, 10), ring(32, 14, 10), ring(44, 22, 10), 'M22 20H42V30H22Z', 'M10 28H54L46 60H18Z'],
  photos: [`M22 8H42V18H56A5 5 0 0 1 61 23V51A5 5 0 0 1 56 56H8A5 5 0 0 1 3 51V23A5 5 0 0 1 8 18H22Z${ring(32, 37, 13)}${ring(32, 37, 7)}`],
}

export function Icon({ k }: { k: ZoneKey }) {
  return (
    <svg className="icon" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor" fillRule="evenodd">
      {ICONS[k].map((d) => <path key={d} d={d} />)}
    </svg>
  )
}
