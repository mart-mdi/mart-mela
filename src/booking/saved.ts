import { slotName, type Booking, type State } from './api'

/** Passes kept on this phone, so they open at the gate even when the network is jammed. */
export interface SavedPass { id: string; code: string; event: string; slot: string; used: boolean }
export interface Saved { at: string; email: string; name: string; roll: string; passes: SavedPass[] }
const KEY = 'mela-passes', SEEN = 'mela-seen'

export const placeOf = (s: State, b: Booking) => {
  const e = s.events.find((x) => x.id === b.event), t = e?.slots.find((x) => x.id === b.slot)
  return { event: e?.name ?? b.event, slot: t ? slotName(t) : '' }
}
export function keep(s: State, email: string) {
  if (!s.profile) return
  const passes = s.bookings.filter((b) => b.status === 'confirmed').map((b) => ({ id: b.id, code: b.code, used: b.checked_in, ...placeOf(s, b) }))
    .sort((a, b) => Number(a.used) - Number(b.used) || a.event.localeCompare(b.event))
  try { localStorage.setItem(KEY, JSON.stringify({ at: s.now, email, name: s.profile.name, roll: s.profile.roll, passes } satisfies Saved)) } catch { /* full or blocked storage: online still works */ }
}
export function kept(): Saved | null {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null; return s?.passes.length ? s : null } catch { return null }
}
export const forget = () => { localStorage.removeItem(KEY); localStorage.removeItem(SEEN); localStorage.removeItem('mela-queue') }

/** The status each booking had the last time this phone looked, to point out what MART changed since. */
export const lastSeen = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '{}') as Record<string, string> } catch { return {} } }
export const markSeen = (list: Booking[]) => { try { localStorage.setItem(SEEN, JSON.stringify(Object.fromEntries(list.map((b) => [b.id, b.status])))) } catch { /* as above */ } }

/** Keeps the page itself on the phone too. Only on the published site. */
export async function keepPage() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register('./sw.js')
    const { active } = await navigator.serviceWorker.ready
    const files = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && /\.(js|css|woff2)$/.test(u))
    active?.postMessage([...new Set([...files, ...[...document.querySelectorAll<HTMLLinkElement | HTMLScriptElement>('link[rel=stylesheet],link[rel=modulepreload],script[src]')].map((x) => ('href' in x ? x.href : x.src)).filter((u) => u.startsWith(location.origin))])])
  } catch { /* no offline copy; nothing else depends on it */ }
}
