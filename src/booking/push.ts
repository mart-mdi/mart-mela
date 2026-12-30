import { rpc } from './api'

/** Notifications on this phone. Android and laptops: any browser. iPhone: only once the site is on the Home Screen. */
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const isIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

const current = async () => (canPush() ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null : null)
const raw = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i])
const tell = (s: PushSubscription) => { const j = s.toJSON(); return rpc<null>('push_on', { p_endpoint: s.endpoint, p_p256dh: j.keys!.p256dh, p_auth: j.keys!.auth }, 3) }

/** True if this phone is set up. Tells the database again each time, in case it dropped the phone. */
export async function pushIsOn(): Promise<boolean> {
  const s = await current()
  if (!s || Notification.permission !== 'granted') return false
  await tell(s)
  return true
}
export async function pushOn(key: string) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in your browser settings, then try again.')
  await navigator.serviceWorker.register('./sw.js')
  const reg = await navigator.serviceWorker.ready, k = raw(key)
  let s = await reg.pushManager.getSubscription()
  if (s && !same(s.options.applicationServerKey, k)) { await s.unsubscribe(); s = null }
  try { s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }) } catch { throw new Error('This browser could not turn notifications on. Try Chrome.') }
  await tell(s)
}
export async function pushOff() {
  const s = await current()
  if (!s) return
  await rpc('push_off', { p_endpoint: s.endpoint }).catch(() => {}) // unsubscribing below is enough: the sender drops dead phones
  await s.unsubscribe()
}
