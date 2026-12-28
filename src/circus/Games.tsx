import { useState, type FormEvent } from 'react'
import { GAMES, SLOTS, SLOTS_ARE_SAMPLES } from '../data/site'
import { checkPerson, cleanPhone, register, REGISTRATION_LIVE, type Errors, type Receipt } from '../lib/registration'
import { Field, focusFirstError, PersonFields, PreviewNote } from './Field'

const rupees = (n: number | null) => (n === null ? '₹ __' : `₹ ${n.toLocaleString('en-IN')}`)

/** Desktop shows both cards side by side; phones walk through them one at a time (data-step). */
export function Games() {
  const [step, setStep] = useState<'pick' | 'details'>('pick')
  const [picked, setPicked] = useState<string[]>([])
  const [slot, setSlot] = useState('')
  const [who, setWho] = useState({ name: '', phone: '', email: '' })
  const [team, setTeam] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const chosen = GAMES.filter((g) => picked.includes(g.id))
  const total = chosen.length === 0 || chosen.some((g) => g.price === null)
    ? null : chosen.reduce((sum, g) => sum + g.price!, 0)
  const teamGame = GAMES.filter((g) => g.team).map((g) => g.name.toLowerCase()).join(', ')

  const checkPicks = (): Errors => ({
    ...(chosen.length === 0 && { games: 'Choose at least one game' }),
    ...(!slot && { slot: 'Pick a time slot' }),
  })

  const go = (to: 'pick' | 'details') => { setStep(to); window.scrollTo(0, 0) }

  const next = () => {
    const e = checkPicks()
    setErrors(e)
    if (!Object.keys(e).length) go('details')
  }

  const submit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const form = ev.currentTarget
    const picks = checkPicks()
    const e = { ...picks, ...checkPerson(who) }
    setErrors(e)
    if (Object.keys(e).length) {
      if (Object.keys(picks).length) go('pick')
      else focusFirstError(form)
      return
    }
    setReceipt(await register({ kind: 'games', ...who, phone: cleanPhone(who.phone), games: picked, slot, team }))
    window.scrollTo(0, 0)
  }

  if (receipt) {
    return (
      <section className="card done" role="status">
        <h1>{receipt.saved ? 'Your slot is booked' : 'That all works'}</h1>
        {!receipt.saved && <p>This is a preview, so no slot has been booked and nothing was saved.</p>}
        <dl>
          <dt>Games</dt><dd>{chosen.map((g) => g.name).join(', ')}</dd>
          <dt>Time slot</dt><dd>{slot}{SLOTS_ARE_SAMPLES && ' (sample)'}</dd>
          <dt>Name</dt><dd>{who.name}</dd>
          {team && <><dt>Team</dt><dd>{team}</dd></>}
          {receipt.saved && <><dt>Pass no.</dt><dd>{receipt.passNo}</dd></>}
        </dl>
        <div className="row">
          <button className="btn" type="button" onClick={() => { setReceipt(null); go('pick') }}>Change my acts</button>
          <a className="btn btn--teal" href="#/pass">Get your entry ticket</a>
        </div>
      </section>
    )
  }

  return (
    <form className="split" data-step={step} onSubmit={submit} noValidate>
      <h1 className="page">Pick your acts</h1>
      {!REGISTRATION_LIVE && <PreviewNote />}

      <section className="card part--pick" aria-labelledby="gg">
        <h2 id="gg">Game Galli</h2>
        <ul className="acts">
          {GAMES.map((g) => {
            const on = picked.includes(g.id)
            return (
              <li key={g.id}>
                <label className="act">
                  <input type="checkbox" checked={on}
                    onChange={() => { setPicked(on ? picked.filter((x) => x !== g.id) : [...picked, g.id]); setErrors({ ...errors, games: undefined }) }} />
                  <span className="act__box" aria-hidden="true" />
                  <span className="act__name">{g.name} {g.players && <small>{g.players}</small>}</span>
                  <span className="act__price">{rupees(g.price)}</span>
                  <span className="act__add" aria-hidden="true">{on ? 'Added' : 'Add'}</span>
                </label>
              </li>
            )
          })}
        </ul>
        {errors.games && <p className="err" role="alert">{errors.games}</p>}

        <fieldset className="slots">
          <legend>Time slot:</legend>
          {SLOTS.map((s) => (
            <label key={s}>
              <input type="radio" name="slot" checked={slot === s} onChange={() => { setSlot(s); setErrors({ ...errors, slot: undefined }) }} />
              <span>{s}</span>
            </label>
          ))}
        </fieldset>
        {errors.slot && <p className="err" role="alert">{errors.slot}</p>}
        {SLOTS_ARE_SAMPLES && <p className="fine">Sample slots. Final timings are not announced yet.</p>}
        <button className="btn btn--block phone-only" type="button" onClick={next}>Next: your details</button>
      </section>

      <section className="card part--details" aria-labelledby="yd">
        <button className="back phone-only" type="button" onClick={() => go('pick')}>← Your acts</button>
        <h2 id="yd">Your details</h2>
        <PersonFields value={who} errors={errors} onChange={(p) => { setWho({ ...who, ...p }); setErrors({ ...errors, ...Object.fromEntries(Object.keys(p).map((k) => [k, undefined])) }) }} />
        <Field id="team" label={`Team name (${teamGame})`} placeholder="Optional" value={team} onChange={(e) => setTeam(e.target.value)} />
        <p className="total" aria-live="polite">
          <span>{chosen.length} {chosen.length === 1 ? 'game' : 'games'}</span><span>{rupees(total)}</span>
        </p>
        <button className="btn btn--mid">Book my slot</button>
      </section>
    </form>
  )
}
