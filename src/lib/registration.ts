/*
 * The one place the forms hand their data over. There is no backend yet, so NOTHING IS SAVED OR
 * SENT: register() returns a sample pass and the pages say so. To go live, replace the body with
 * the real call (seat claim must happen on the server), return saved: true and the real pass number.
 */
export interface Person { name: string; phone: string; email: string }
export type Registration =
  | (Person & { kind: 'games'; games: string[]; slot: string; team: string })
  | (Person & { kind: 'entry'; role: string; people: number })

export interface Receipt { passNo: string; saved: boolean }

export const REGISTRATION_LIVE = false

export async function register(_data: Registration): Promise<Receipt> {
  return { passNo: 'MM-0000', saved: false }
}

/** "+91 98765 43210" and "098765 43210" both become "9876543210". */
export const cleanPhone = (raw: string) => {
  const d = raw.replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('91')) return d.slice(2)
  if (d.length === 11 && d.startsWith('0')) return d.slice(1)
  return d
}

export type Errors = Partial<Record<string, string>>

export function checkPerson(p: Person): Errors {
  const e: Errors = {}
  if (!p.name.trim()) e.name = 'Enter your name'
  if (!/^[6-9]\d{9}$/.test(cleanPhone(p.phone))) e.phone = 'Enter a 10-digit mobile number'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) e.email = 'Enter an email like you@example.com'
  return e
}
