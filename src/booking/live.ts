import { useSyncExternalStore } from 'react'
import { clock, when, type Booking, type State } from './api'

/** The last thing the database told this phone, shared by the booking page and the strip so neither asks twice. */
export interface Live { s: State; skew: number; at: number }
let live: Live | null = null
const subs = new Set<() => void>()
export const publish = (s: State | null) => {
  live = s && { s, skew: Date.parse(s.now) - Date.now(), at: Date.now() }
  subs.forEach((f) => f())
}
export const getLive = () => live
export const useLive = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, getLive)

/** Set while someone is signed in, so visitors who are not never load any of this. */
const FLAG = 'mela-live'
export const signedInHere = () => localStorage.getItem(FLAG) === '1'
export const mark = (on: boolean) => {
  if (on === signedInHere()) return
  if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG)
  window.dispatchEvent(new Event(FLAG))
}

/** Where someone stood when they joined each waitlist, to show how far they have come. */
const QUEUE = 'mela-queue'
export function startOf(list: Booking[]): Record<string, number> {
  let was: Record<string, number> = {}
  try { was = JSON.parse(localStorage.getItem(QUEUE) ?? '{}') as Record<string, number> } catch { /* start again */ }
  const next = Object.fromEntries(list.filter((b) => b.status === 'waitlist').map((b) => [b.id, Math.max(was[b.id] ?? 0, (b.ahead ?? 0) + 1)]))
  try { localStorage.setItem(QUEUE, JSON.stringify(next)) } catch { /* the current place still shows */ }
  return next
}

export const span = (ms: number) => {
  const m = Math.max(0, Math.ceil(ms / 60_000))
  if (ms < 600_000) { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
  return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
}

export interface Item { id: string; chip: string; text: string; value: string; note?: string; to: 'passes' | 'events'; urgent?: boolean }
const DAY = 86_400_000
const ist = (t: number) => new Date(t).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
/** Just the time if it is today, otherwise the day as well. */
const at = (iso: string, now: number) => (ist(Date.parse(iso)) === ist(now) ? clock(iso) : when(iso))

/** What is worth showing right now, most pressing first. */
export function items(s: State, now: number, start: Record<string, number>): Item[] {
  const out: (Item & { rank: number })[] = []
  const active = new Set<string>()
  for (const b of s.bookings) {
    const e = s.events.find((x) => x.id === b.event), slot = e?.slots.find((t) => t.id === b.slot)
    if (!e || !slot) continue
    const id = b.id, where = `${e.name}, ${slot.label}`
    if (b.status === 'held') {
      const ms = Date.parse(b.hold_until!) - now
      if (ms > 0) { active.add(e.id); out.push({ id, chip: 'Pay', text: `₹${b.amount} for ${e.name}`, value: span(ms), note: `${slot.label} is yours until then`, to: 'passes', urgent: true, rank: ms }) }
    } else if (b.status === 'confirmed') {
      active.add(e.id)
      if (b.checked_in) continue
      const ms = slot.starts ? Date.parse(slot.starts) - now : NaN
      if (Number.isNaN(ms)) out.push({ id, chip: 'Booked', text: where, value: '', note: 'MART will add the time here', to: 'passes', rank: 8 * DAY })
      else if (ms > 0) out.push({ id, chip: 'Next', text: `${e.name}, ${at(slot.starts!, now)}`, value: span(ms), note: slot.label, to: 'passes', urgent: ms < 900_000, rank: ms < 900_000 ? ms : DAY + ms / 1000 })
      else if (ms > -1_800_000) out.push({ id, chip: 'Now', text: where, value: 'Go!', note: `Started at ${clock(slot.starts!)}`, to: 'passes', urgent: true, rank: 1 })
    } else if (b.status === 'waitlist') {
      active.add(e.id)
      const place = (b.ahead ?? 0) + 1, was = start[b.id] ?? place
      out.push({ id, chip: 'Waitlist', text: where, value: `#${place}`, note: was > place ? `Up from #${was}` : place === 1 ? 'You are next in line' : 'Moves when someone gives up a seat', to: 'passes', rank: 3 * DAY + place })
    } else if (b.status === 'review') {
      active.add(e.id); out.push({ id, chip: 'Checking', text: `Payment for ${e.name}`, value: '', note: 'Your seat is kept meanwhile', to: 'passes', rank: 7 * DAY })
    }
  }
  for (const e of s.events) {
    if (!s.follows.includes(e.id) || active.has(e.id) || (e.closes_at && Date.parse(e.closes_at) <= now)) continue
    const ms = e.opens_at ? Date.parse(e.opens_at) - now : NaN, left = e.slots.reduce((n, t) => n + t.left, 0)
    if (Number.isNaN(ms)) out.push({ id: e.id, chip: 'Opens', text: e.name, value: 'Soon', note: 'No opening time yet', to: 'events', rank: 9 * DAY })
    else if (ms > 0) out.push({ id: e.id, chip: 'Opens', text: e.name, value: span(ms), note: `Booking opens ${at(e.opens_at!, now)}`, to: 'events', urgent: ms < 300_000, rank: ms < 300_000 ? ms : 2 * DAY + ms / 1000 })
    else out.push({ id: e.id, chip: 'Open', text: `Book ${e.name}`, value: left ? `${left} left` : 'Full', note: left ? 'Pick a slot now' : 'You can still join the waitlist', to: 'events', urgent: left > 0 && ms > -600_000, rank: ms > -600_000 && left ? 2 : 4 * DAY })
  }
  return out.sort((a, b) => a.rank - b.rank)
}
