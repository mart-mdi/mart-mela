import { useRef } from 'react'
import { FireTitle } from '../components/FireTitle'
import { Padlock, Tape } from '../components/Lockdown'
import { Shot } from '../components/Panel'

/** Locked until MART opens registration: a lit stall behind a shutter that will not open. */
export function Register() {
  const shutter = useRef<HTMLDivElement>(null)
  const rattle = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = shutter.current
    el?.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation)) a.cancel() })
    el?.animate(
      [0, -7, 1, -4, 0.5, -1.5, 0].map((y) => ({ transform: `translateY(${y}%)` })),
      { duration: 620, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    )
  }
  return (
    <main id="main" tabIndex={-1} className="page page--register">
      <div className="stall">
        <div aria-hidden="true"><Shot s={{ label: 'Laser Tag', video: 'laser', at: 'card__pic', focus: '50% 40%' }} order={0} /></div>
        <div className="shutter" ref={shutter} aria-hidden="true" />
        <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>
        <Tape className="tape--x1" />
        <Tape className="tape--x2" />
        <button type="button" className="stall__lock" aria-label="Rattle the shutter" onClick={rattle}><Padlock /></button>
        <div className="title" style={{ ['--fit' as string]: 6.4 }}><FireTitle words={['Locked']} label="Registration is locked" lit cool /></div>
        <p className="big">Registration opens right here, before the Mela. Popular events fill up in minutes.</p>
        <p><a className="btn" href="#/events">Choose your events</a></p>
      </div>
      <section className="steps">
        <h2>How it will work</h2>
        <ol>
          <li><strong>Sign in early</strong>Do it before opening time, so all you have left to do is tap.</li>
          <li><strong>Pick your event</strong>If it is full, you join the waiting list.</li>
          <li><strong>Show your pass</strong>It lives on your phone. Bring it to the event.</li>
        </ol>
        <p className="team">On the MART team? <a href="#/book">Test the booking demo</a></p>
      </section>
    </main>
  )
}
