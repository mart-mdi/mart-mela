import { useEffect, useState, type FormEvent } from 'react'
import { MAX_PEOPLE } from '../data/site'
import { checkPerson, cleanPhone, register, REGISTRATION_LIVE, type Errors, type Receipt } from '../lib/registration'
import { Field, focusFirstError, PersonFields, PreviewNote } from './Field'
import { saveTicket, Ticket } from './Ticket'

const ROLES = ['Student', 'Faculty', 'Outside guest']
const onPhone = () => window.matchMedia('(max-width: 760px)').matches

export function Pass() {
  const [who, setWho] = useState({ name: '', phone: '', email: '' })
  const [role, setRole] = useState('')
  const [people, setPeople] = useState('1')
  const [errors, setErrors] = useState<Errors>({})
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const count = Number(people)
  const countOk = Number.isInteger(count) && count >= 1 && count <= MAX_PEOPLE
  const ticket = { name: who.name.trim(), people: countOk ? count : 1, receipt }

  // Any edit clears the receipt, so a ticket never shows details that were not submitted.
  // Print once the finished ticket is on the page. Phones save it as a picture instead.
  useEffect(() => {
    if (!receipt) return
    if (onPhone()) window.scrollTo(0, 0)
    else window.print()
  }, [receipt])

  const submit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const form = ev.currentTarget
    const e = checkPerson(who)
    if (!role) e.role = 'Choose one'
    if (!countOk) e.people = `Enter a number from 1 to ${MAX_PEOPLE}`
    setErrors(e)
    if (Object.keys(e).length) return void focusFirstError(form)
    setReceipt(await register({ kind: 'entry', ...who, phone: cleanPhone(who.phone), role, people: count }))
  }

  return (
    <div className="split" data-step={receipt ? 'ticket' : 'form'}>
      <h1 className="page">Get your ticket</h1>
      {!REGISTRATION_LIVE && <PreviewNote />}

      <form className="card part--form" onSubmit={submit} noValidate>
        <h2>Entry registration</h2>
        <PersonFields value={who} errors={errors} onChange={(p) => { setWho({ ...who, ...p }); setErrors({ ...errors, ...Object.fromEntries(Object.keys(p).map((k) => [k, undefined])) }); setReceipt(null) }} />
        <div className="field">
          <label htmlFor="role">I am a</label>
          <select id="role" value={role} data-empty={!role} onChange={(e) => { setRole(e.target.value); setErrors({ ...errors, role: undefined }); setReceipt(null) }}
            aria-invalid={!!errors.role} aria-describedby={errors.role ? 'role-e' : undefined}>
            <option value="" disabled>Student / Faculty / Outside guest</option>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          {errors.role && <p className="err" id="role-e">{errors.role}</p>}
        </div>
        <Field id="people" label="Number of people" type="number" inputMode="numeric" min={1} max={MAX_PEOPLE}
          value={people} error={errors.people} onChange={(e) => { setPeople(e.target.value); setErrors({ ...errors, people: undefined }); setReceipt(null) }} />
        <button className="btn"><span className="wide-only">Print my ticket</span><span className="phone-only">Get my ticket</span></button>
      </form>

      <div className="part--ticket">
        <Ticket t={ticket} />
        {receipt && (
          <div className="row ticket__do">
            <button className="btn" type="button" onClick={() => saveTicket(ticket)}>Save ticket</button>
            <button className="back phone-only" type="button" onClick={() => setReceipt(null)}>← Change my details</button>
          </div>
        )}
      </div>
    </div>
  )
}
