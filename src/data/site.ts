// Everything on the circus site that MART will want to change, in one place.

/** What opens at the plain address: 'circus' (the new site) or 'teaser' (the lockdown page).
 *  Whichever is not chosen stays reachable at #/teaser or #/home. */
export const FRONT_PAGE: 'circus' | 'teaser' = 'circus'

export type ZoneKey = 'games' | 'crafts' | 'food' | 'photos'

export const ZONES: { key: ZoneKey; name: string; blurb: string }[] = [
  { key: 'games', name: 'Game Galli', blurb: 'VR, laser tag and games' },
  { key: 'crafts', name: 'Karigar Corner', blurb: 'Bangle making and crafts' },
  { key: 'food', name: 'Chatpata Chowk', blurb: 'Food stalls' },
  { key: 'photos', name: 'Snap Adda', blurb: 'Photo booths' },
]

export interface Game {
  id: string
  name: string
  /** Shown small beside the name. Leave out until MART confirms it. */
  players?: string
  /** Rupees. null shows "₹ __" until MART sets it. */
  price: number | null
  /** Team games ask for a team name. */
  team?: boolean
}

// Names come from MART's lineup in events.ts.
export const GAMES: Game[] = [
  { id: 'vr', name: 'VR Games', players: '1 player', price: null },
  { id: 'laser', name: 'Laser Tag', players: 'Team game', price: null, team: true },
  { id: 'paintball', name: 'Paintball', price: null },
  { id: 'ps5', name: 'PlayStation 5', price: null },
  { id: 'balloon', name: 'Balloon Shooting', price: null },
  { id: 'hockey', name: 'Air Hockey', price: null },
  { id: 'cricket', name: 'Cricket Bowling Machine', price: null },
]

// SAMPLE slots from the mockup, not confirmed by MART. Set SLOTS_ARE_SAMPLES to false once they are real.
export const SLOTS = ['11–1', '2–4', '5–7']
export const SLOTS_ARE_SAMPLES = true

export const MAX_PEOPLE = 10
