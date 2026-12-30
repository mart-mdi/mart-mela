import { createClient } from '@supabase/supabase-js'

export type Status = 'held' | 'review' | 'confirmed' | 'waitlist' | 'cancelled' | 'expired' | 'rejected'
export interface Booking { id: string; event: string; slot: number; status: Status; hold_until: string | null; amount: number; code: string; checked_in: boolean; by_mart: boolean; ahead: number | null }
export interface Slot { id: number; label: string; starts: string | null; left: number }
export interface MelaEvent { id: string; name: string; price: number; opens_at: string | null; closes_at: string | null; slots: Slot[] }
export interface State {
  follows: string[]; push_key: string | null
  allowed: true; admin: boolean; lead: boolean; demo: boolean; now: string
  upi: { id: string | null; name: string | null }
  profile: { name: string; roll: string; phone: string } | null
  events: MelaEvent[]; bookings: Booking[]
}
export interface Row {
  id: string; event_id: string; slot_id: number; name: string; roll_no: string; phone: string | null; email: string | null; status: Status
  amount: number; utr: string | null; screenshot: string | null; code: string; added_by: string | null; checked_in_at: string | null; checked_in_by: string | null; decided_by: string | null; created_at: string
}
export interface DeskEvent { id: string; name: string; price: number; opens_at: string | null; closes_at: string | null; hold_minutes: number; promote_minutes: number; slots: { id: number; label: string; capacity: number; starts_at: string | null }[] }
export interface DeskState { open_to_all: boolean; team: { email: string; lead: boolean }[]; testers: string[]; events: DeskEvent[]; bookings: Row[] }

const LOCAL = import.meta.env.VITE_LOCAL_DB as string | undefined // npm run demo
export const isLocal = !!LOCAL
// Both public by design: every table is closed, and the few callable functions check who is asking.
// NEVER put an sb_secret_ key in this repo.
const sb = LOCAL ? null : createClient('https://osdbjtoohhimimisaryk.supabase.co', 'sb_publishable_XNnJSwuFXNLczWNvu4CiuA_uaPqKwRx', { auth: { storageKey: 'mart-mela-auth' } })

const SAY: Record<string, string> = {
  not_allowed: 'This account cannot book yet.',
  not_admin: 'This account is not on the MART desk list.',
  not_lead: 'Only a MART lead can change that.',
  not_yourself: 'You cannot change your own access. Ask another lead.',
  bad_email: 'Check that email address.',
  not_open: 'Booking for this event has not opened yet.',
  closed: 'Booking for this event has closed.',
  no_profile: 'Fill in your details first.',
  roll_taken: 'That roll number is already used by another account. Ask MART.',
  roll_locked: 'Your roll number is fixed once you have a booking. Ask MART to change it.',
  bad_utr: 'The UPI reference is 12 digits. Find it in your payment app.',
  no_screenshot: 'Add a screenshot of the payment.',
  utr_used: 'That UPI reference is already used on another booking.',
  hold_over: 'Your time to pay ran out, so the seat was released. If you have paid, show MART.',
  ask_mart: 'This one is paid for. Ask MART to cancel it.',
  full: 'That slot is full.',
  already_booked: 'That roll number already has a booking for this event. Check with the MART desk.',
  bookings_one_per_event: 'That roll number already has a booking for the same event.',
  bookings_utr: 'That UPI reference is already used on another booking.',
  event_exists: 'There is already an event with that name. Edit that one, or pick another name.',
  no_roll: 'Nobody has signed up with that roll number.',
  no_booking: 'No booking matches that code.',
  has_bookings: 'People have booked this, so it cannot be removed. Set its seats to 0 to stop new bookings.',
  bad_upi: 'Check the UPI ID. It looks like name@bank.',
  push_unknown: 'Notifications do not work in this browser. Try Chrome.',
  bad_payee: 'Enter the name people should see when they pay.',
  slots_event_id_label_key: 'This event already has a slot with that name.',
  too_many_jobs: 'The list is full. Remove some finished jobs first.',
  jobs_title_check: 'Say what needs doing in a few words.',
  cannot_change: 'That booking has already changed. Refresh and look again.',
  profiles_name_check: 'Enter your full name.',
  profiles_roll_no_check: 'Check the roll number.',
  profiles_phone_check: 'Enter a 10-digit mobile number.',
}
class Refused extends Error {}
function refusal(message: string) {
  const known = Object.keys(SAY).find((k) => message.includes(k))
  return known ? new Refused(SAY[known]) : new Error('Could not reach MART Mela. Check your connection and try again.')
}

/** Calls the database. Safe to repeat for claims: a second call returns the same booking. */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}, tries = 1): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      if (LOCAL) {
        const r = await fetch(`${LOCAL}/rpc/${fn}`, { method: 'POST', headers: { 'x-user': localUser() ?? '' }, body: JSON.stringify(args) })
        const j = await r.json()
        if (!r.ok) throw refusal(j.message)
        return j as T
      }
      const { data, error } = await sb!.rpc(fn, args)
      if (error) throw refusal(`${error.message} ${error.details ?? ''}`)
      return data as T
    } catch (e) {
      if (e instanceof Refused) throw e
      if (i >= tries) throw refusal('')
      await new Promise((r) => setTimeout(r, 400 * i + Math.random() * 600)) // spread the retries out
    }
  }
}

const localUser = () => localStorage.getItem('mela-demo-user')

export async function whoAmI(): Promise<string | null> {
  if (LOCAL) return localUser()
  const { data, error } = await sb!.auth.getSession()
  if (error && !data.session) throw refusal('') // no network to renew the sign-in: that is not "signed out"
  return data.session?.user.email ?? null
}
export async function signInLocal(email: string) { localStorage.setItem('mela-demo-user', email) }
export async function signInGoogle(token: string, nonce: string) {
  const { error } = await sb!.auth.signInWithIdToken({ provider: 'google', token, nonce })
  if (error) throw new Error('Google sign-in did not go through. Try again.')
}
export async function signOut() {
  if (LOCAL) localStorage.removeItem('mela-demo-user')
  else await sb!.auth.signOut({ scope: 'local' })
}

/** Payment screenshot: shrunk on the phone, then stored in the student's own private folder. */
export async function uploadShot(file: File): Promise<string> {
  const img = await createImageBitmap(file).catch(() => { throw new Error('That file is not a picture we can open.') })
  const k = Math.min(1, 1400 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('That picture could not be read.'))), 'image/jpeg', 0.72))
  const name = `${crypto.randomUUID()}.jpg`
  if (LOCAL) {
    const { uid } = await fetchUid()
    const r = await fetch(`${LOCAL}/shot/${uid}/${name}`, { method: 'POST', headers: { 'x-user': localUser() ?? '' }, body: blob })
    if (!r.ok) throw new Error('The screenshot did not upload. Try again.')
    return `${uid}/${name}`
  }
  const { data } = await sb!.auth.getSession()
  const path = `${data.session?.user.id}/${name}`
  const { error } = await sb!.storage.from('payments').upload(path, blob, { contentType: 'image/jpeg' })
  if (error) throw new Error('The screenshot did not upload. Try again.')
  return path
}
const fetchUid = async () => (await fetch(`${LOCAL}/uid`, { method: 'POST', headers: { 'x-user': localUser() ?? '' } })).json() as Promise<{ uid: string }>

export async function shotUrl(path: string): Promise<string> {
  if (LOCAL) return `${LOCAL}/shot/${path}`
  const { data, error } = await sb!.storage.from('payments').createSignedUrl(path, 600)
  if (error) throw new Error('Could not open the screenshot.')
  return data.signedUrl
}

export const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '\u00a0')
/** "Slot 2, 3:00 pm" once MART has set the time. */
export const slotName = (t: { label: string; starts: string | null }) => (t.starts ? `${t.label}, ${clock(t.starts)}` : t.label)
export const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export interface Job { id: number; title: string; place: string | null; owner: string | null; urgent: boolean; created_by: string | null; done_at: string | null; done_by: string | null }
/** The desk's live numbers. Small, because every open desk asks for it twice a minute. */
export interface Today {
  now: string; open_to_all: boolean; people: number; received: number; claimed: number; jobs: Job[]
  events: { id: string; name: string; price: number; opens_at: string | null; closes_at: string | null; slots: { id: number; label: string; starts: string | null; capacity: number; taken: number; waiting: number; to_check: number; confirmed: number; here: number }[] }[]
}
