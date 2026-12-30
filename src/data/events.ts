// The MART Mela lineup, as MART supplied it (Dec 2026). No times on the site: MART's call.
// `heat` is the wanted-star rating: how wild the thing is. Our call, not MART's; tweak freely.

export type Zone = 'arena' | 'day' | 'roam' | 'stage'

export type ArtKey =
  | 'fire' | 'shadow' | 'retro' | 'jungle' | 'mouse' | 'bull' | 'caricature' | 'bangle'
  | 'hockey' | 'cricket' | 'balloon' | 'sumo' | 'candy' | 'pottery' | 'unicycle'
  | 'gorilla' | 'stilt' | 'panda' | 'laser' | 'paintball' | 'vr' | 'ps5' | 'facepaint' | 'food'

export interface MelaEvent {
  id: ArtKey
  name: string
  line: string
  zone: Zone
  heat: 1 | 2 | 3 | 4 | 5
  wide?: boolean
}

export const FEST = {
  name: 'MART Mela',
  date: 'Sun 17 Jan 2027',
  venue: 'MDI Gurgaon',
  // The lockdown lifts as 17 Jan begins, IST.
  opensAt: '2027-01-17T00:00:00+05:30',
}

export const EVENTS: MelaEvent[] = [
  // Laser tag (and likely paintball) will be capped, registered events.
  { id: 'laser', name: 'Laser Tag', line: 'Lights off. Vests on. Trust nobody.', zone: 'arena', heat: 5, wide: true },
  { id: 'paintball', name: 'Paintball', line: 'Wear something you hate.', zone: 'arena', heat: 5 },
  { id: 'vr', name: 'VR Games', line: 'Step into another world. Try not to walk into this one.', zone: 'arena', heat: 4 },
  { id: 'ps5', name: 'PlayStation 5', line: 'Controllers out. Settle it on screen.', zone: 'arena', heat: 3, wide: true },

  { id: 'jungle', name: 'Jungle Bouncy', line: 'Shoes off. Dignity optional.', zone: 'day', heat: 4, wide: true },
  { id: 'mouse', name: 'Mickey Mouse, the big one', line: 'The biggest inflatable on the lawn.', zone: 'day', heat: 3 },
  { id: 'bull', name: 'Bull Ride', line: 'Hold on. Then hold on harder.', zone: 'day', heat: 5 },
  { id: 'sumo', name: 'Sumo Fight', line: 'Suit up. Push. Fall over.', zone: 'day', heat: 5 },
  { id: 'cricket', name: 'Cricket Bowling Machine', line: 'Face the machine. Keep your stumps.', zone: 'day', heat: 4, wide: true },
  { id: 'balloon', name: 'Balloon Shooting', line: 'Aim. Pop. Brag.', zone: 'day', heat: 3 },
  { id: 'hockey', name: 'Air Hockey', line: 'Best of seven. No mercy.', zone: 'day', heat: 3 },
  { id: 'caricature', name: 'Caricature', line: 'Three artists. One big head. Yours.', zone: 'day', heat: 1 },
  { id: 'bangle', name: 'Lakh Bangle Maker', line: 'Watch it made. Wear it home.', zone: 'day', heat: 1 },
  { id: 'pottery', name: 'Pottery', line: 'Get your hands on the wheel.', zone: 'day', heat: 2 },
  { id: 'facepaint', name: 'Face Paint', line: 'Leave looking like someone else.', zone: 'day', heat: 1 },
  { id: 'food', name: 'Food Stalls', line: 'Eat your way round the mela.', zone: 'day', heat: 2, wide: true },
  { id: 'candy', name: 'Candy Floss', line: 'Pink clouds, on a stick.', zone: 'day', heat: 1 },

  { id: 'unicycle', name: 'Unicycle Artist', line: 'One wheel. Zero chill.', zone: 'roam', heat: 3 },
  { id: 'stilt', name: 'Stilt Walker', line: 'Look up.', zone: 'roam', heat: 2 },
  { id: 'gorilla', name: 'Gorilla', line: 'Loose on campus. Do not feed.', zone: 'roam', heat: 4 },
  { id: 'panda', name: 'Panda', line: 'Free hugs, probably.', zone: 'roam', heat: 1 },

  { id: 'fire', name: 'Fire Juggler', line: 'Things that should not be thrown, thrown.', zone: 'stage', heat: 5 },
  { id: 'shadow', name: 'Shadow Show', line: 'Two hands, one lamp, a whole story.', zone: 'stage', heat: 2 },
  { id: 'retro', name: 'Retro Musician', line: 'Old songs, loud. Sing along.', zone: 'stage', heat: 3 },
]
