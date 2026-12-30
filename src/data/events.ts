// The MART Mela lineup, as MART supplied it (Dec 2026). No times on the site: MART's call.
// `heat` is the wanted-star rating: how wild the thing is. Our call, not MART's; tweak freely.

export type Zone = 'games' | 'crafts' | 'food' | 'photos' | 'stage'

// Zone names are MART's own, from the team's mockup; the night stage is ours.
export const ZONES: { key: Zone; name: string; blurb: string }[] = [
  { key: 'games', name: 'Game Galli', blurb: 'Laser tag, paintball, bulls and bouncies. Bring someone to beat.' },
  { key: 'crafts', name: 'Karigar Corner', blurb: 'Things made by hand, some of them by yours.' },
  { key: 'food', name: 'Chatpata Chowk', blurb: 'Food stalls. Come hungry.' },
  { key: 'photos', name: 'Snap Adda', blurb: 'Photo booths, and the characters you will want in the picture.' },
  { key: 'stage', name: 'Night Stage', blurb: 'Fire, shadows and old songs once the lights go down.' },
]

export type ArtKey =
  | 'arcade' | 'perfume'
  | 'fire' | 'shadow' | 'retro' | 'jungle' | 'mouse' | 'bull' | 'caricature' | 'bangle'
  | 'hockey' | 'cricket' | 'balloon' | 'sumo' | 'candy' | 'pottery' | 'unicycle'
  | 'booths' | 'gorilla' | 'stilt' | 'panda' | 'laser' | 'paintball' | 'vr' | 'ps5' | 'facepaint' | 'food'

export interface MelaEvent {
  id: ArtKey
  name: string
  line: string
  zone: Zone
  heat: 1 | 2 | 3 | 4 | 5
  /** File in public/. No photo yet: the event gets a printed poster instead. */
  photo?: string
  /** Clip in public/video that plays on the event's card. Only the light ones (about 1 MB or less). */
  clip?: string
  /** How much of the photo wall it takes. */
  span?: 'lead' | 'wide' | 'tall' | 'full'
}

export const FEST = {
  name: 'MART Mela',
  date: 'Sat 16 Jan 2027',
  venue: 'MDI Gurgaon',
  // The lockdown lifts as 16 Jan begins, IST.
  opensAt: '2027-01-16T00:00:00+05:30',
}

export const EVENTS: MelaEvent[] = [
  // Laser tag (and likely paintball) will be capped, registered events.
  { id: 'laser', name: 'Laser Tag', line: 'Lights off. Vests on. Trust nobody.', zone: 'games', heat: 5, photo: 'cuts/laser.jpg', clip: 'laser', span: 'lead' },
  { id: 'paintball', name: 'Paintball', line: 'Wear something you hate.', zone: 'games', heat: 5, photo: 'cuts/paintball.jpg', clip: 'paintball' },
  { id: 'vr', name: 'VR Games', line: 'Step into another world. Try not to walk into this one.', zone: 'games', heat: 4, photo: 'cuts/vr.jpg', clip: 'vr' },
  { id: 'ps5', name: 'PlayStation 5', line: 'Controllers out. Settle it on screen.', zone: 'games', heat: 3, photo: 'cuts/ps5.jpg', clip: 'ps5' },

  { id: 'jungle', name: 'Jungle Bouncy', line: 'Shoes off. Dignity optional.', zone: 'games', heat: 4, photo: 'cuts/bouncy.jpg', span: 'wide' },
  { id: 'mouse', name: 'Mickey Mouse, the big one', line: 'The biggest inflatable on the lawn.', zone: 'games', heat: 3, photo: 'img/mouse.jpg' },
  { id: 'bull', name: 'Bull Ride', line: 'Hold on. Then hold on harder.', zone: 'games', heat: 5, photo: 'cuts/bull.jpg' },
  { id: 'sumo', name: 'Sumo Fight', line: 'Suit up. Push. Fall over.', zone: 'games', heat: 5, photo: 'img/sumo.jpg' },
  { id: 'cricket', name: 'Cricket Bowling Machine', line: 'Face the machine. Keep your stumps.', zone: 'games', heat: 4, photo: 'img/cricket.jpg', span: 'wide' },
  { id: 'balloon', name: 'Balloon Shooting', line: 'Aim. Pop. Brag.', zone: 'games', heat: 3, photo: 'cuts/balloons.jpg' },
  { id: 'hockey', name: 'Air Hockey', line: 'Best of seven. No mercy.', zone: 'games', heat: 3, photo: 'img/hockey.jpg' },
  { id: 'arcade', name: 'Arcade Games', line: 'One more go. Then one more.', zone: 'games', heat: 3, span: 'full', photo: 'img/arcade.jpg' },
  { id: 'pottery', name: 'Pottery', line: 'Get your hands on the wheel.', zone: 'crafts', heat: 2, photo: 'img/pottery.jpg', span: 'lead' },
  { id: 'caricature', name: 'Caricature', line: 'Three artists. One big head. Yours.', zone: 'crafts', heat: 1, photo: 'img/caricature.jpg' },
  { id: 'bangle', name: 'Lakh Bangle Maker', line: 'Watch it made. Wear it home.', zone: 'crafts', heat: 1, photo: 'img/bangle.jpg', span: 'wide' },
  { id: 'perfume', name: 'Perfume Making', line: 'Mix a scent nobody else has.', zone: 'crafts', heat: 1, photo: 'img/perfume.jpg' },
  { id: 'facepaint', name: 'Face Paint', line: 'Leave looking like someone else.', zone: 'crafts', heat: 1, photo: 'cuts/facepaint.jpg', clip: 'facepaint', span: 'full' },
  { id: 'food', name: 'Food Stalls', line: 'Eat your way round the mela.', zone: 'food', heat: 2, photo: 'img/food.jpg', span: 'wide' },
  { id: 'candy', name: 'Candy Floss', line: 'Pink clouds, on a stick.', zone: 'food', heat: 1, photo: 'cuts/candy.jpg', clip: 'candy', span: 'wide' },

  { id: 'booths', name: 'Photo Booths', line: 'Props, poses, proof you were here.', zone: 'photos', heat: 1, photo: 'img/mela-photobooth.jpg', span: 'lead' },
  { id: 'unicycle', name: 'Unicycle Artist', line: 'One wheel. Zero chill.', zone: 'photos', heat: 3, photo: 'img/unicycle.jpg' },
  { id: 'stilt', name: 'Stilt Walker', line: 'Look up.', zone: 'photos', heat: 2, photo: 'img/mela-stilts.jpg' },
  { id: 'gorilla', name: 'Gorilla', line: 'Loose on campus. Do not feed.', zone: 'photos', heat: 4, photo: 'img/gorilla.jpg' },
  { id: 'panda', name: 'Panda', line: 'Free hugs, probably.', zone: 'photos', heat: 1, photo: 'img/panda.jpg' },

  { id: 'fire', name: 'Fire Juggler', line: 'Things that should not be thrown, thrown.', zone: 'stage', heat: 5, photo: 'cuts/fire.jpg', clip: 'fire', span: 'lead' },
  { id: 'shadow', name: 'Shadow Show', line: 'Two hands, one lamp, a whole story.', zone: 'stage', heat: 2, photo: 'img/shadow.jpg', span: 'tall' },
  { id: 'retro', name: 'Retro Musician', line: 'Old songs, loud. Sing along.', zone: 'stage', heat: 3, photo: 'img/retro.jpg', span: 'tall' },
]
