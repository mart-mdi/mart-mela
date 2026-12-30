import { useState } from 'react'
import type { DeskState, Row } from '../booking/api'

export const STATUS: Record<Row['status'], string> = { held: 'Paying', review: 'Check payment', confirmed: 'Confirmed', waitlist: 'Waitlist', cancelled: 'Cancelled', expired: 'Ran out of time', rejected: 'Payment refused' }
export type Run = (fn: string, args: Record<string, unknown>) => Promise<boolean>
export interface P { d: DeskState; run: Run; busy: boolean; where: (b: Row) => string }
export const go = (view: string, more: Record<string, string> = {}) => { location.hash = `#/desk?${new URLSearchParams({ v: view, ...more }).toString()}` }
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const many = (n: number, one: string, more = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : more}`

export function Sure({ label, ask, go, disabled }: { label: string; ask: string; go: () => Promise<unknown>; disabled: boolean }) {
  const [on, setOn] = useState(false)
  return on
    ? <><button className="btn btn--ghost" disabled={disabled} onClick={() => void go()}>{ask}</button><button className="link" onClick={() => setOn(false)}>Keep</button></>
    : <button className="link" onClick={() => setOn(true)}>{label}</button>
}
