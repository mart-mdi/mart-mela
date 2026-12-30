import { useState } from 'react'
import { Tape } from '../components/Lockdown'
import { Shot } from '../components/Panel'
import { Scene } from '../components/Scene'
import { Shooter } from '../components/Shooter'

const MAIL = 'mailto:mart@mdi.ac.in?subject=Sponsoring%20MART%20Mela%202027'

// Ways to take part are starting points for a conversation, not confirmed packages.
const WAYS: [string, string][] = [
  ['Put your name on an event', 'Laser tag, the bull ride, the night stage: pick one and it carries your brand all day.'],
  ['Run a stall', 'Sell, sample or demo in the middle of the crowd.'],
  ['Be on the website', 'Students come here to see the line-up and to register, so they see you before the day too.'],
  ['Give away something good', 'Prizes, vouchers and goodies for the people who win, or the ones who fall off the bull.'],
]

/** Type a name and see it on the tape and on an event. Nothing is saved or sent. */
function Preview() {
  const [name, setName] = useState('')
  const brand = name.trim() || 'Your brand'
  return (
    <section className="preview" aria-labelledby="preview-h">
      <h2 id="preview-h">See your name on it</h2>
      <label>Brand name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={22} placeholder="Your brand" autoComplete="off" enterKeyHint="done" />
      </label>
      <div className="preview__set" aria-hidden="true">
        <Shot s={{ label: 'Laser Tag', video: 'laser', at: 'card__pic', focus: '50% 40%' }} order={0} lazy />
        <Tape className="tape--brand1" words={[brand, 'at MART Mela']} />
        <Tape className="tape--brand2" words={['MART Mela', `with ${brand}`]} />
        <p className="preview__event">Laser Tag<span>by {brand}</span></p>
      </div>
      <p>Just an example of how it could look.</p>
    </section>
  )
}

export function Sponsors() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Scene clips={['fire', 'candy']} words={['Back', 'the Mela']} fit={8}>
        <p className="big">Put your brand in the middle of it, on Saturday 16 January 2027.</p>
        <p><a className="btn" href={MAIL}>Email the MART team</a></p>
      </Scene>

      <section className="lede">
        <p className="shout">MART Mela brings MDI Gurgaon's students to one place, for one day. Last time, laser tag alone drew hundreds of registrations within minutes of opening.</p>
      </section>

      <Preview />

      <section className="ways">
        <h2>Ways to be part of it</h2>
        <ul>{WAYS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ul>
      </section>

      <section className="close">
        <h2>You'd be working with shopkeepers</h2>
        <p className="big">MART runs MDI Gurgaon's student store all year: buying, stock, accounts and merchandise. We are non-profit, and what the store makes goes to a social cause.</p>
        <p>Have something else in mind? Tell us. We shape each partnership with the brand.</p>
        <p className="row"><a className="btn" href={MAIL}>Email the MART team</a><a className="btn btn--ghost" href="#/about">More about MART</a></p>
      </section>
      <Shooter on="click" />
    </main>
  )
}
