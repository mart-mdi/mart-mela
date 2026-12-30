import { useState } from 'react'
import { Tape } from '../components/Lockdown'
import { Shot } from '../components/Panel'
import { Scene } from '../components/Scene'
import { Shooter } from '../components/Shooter'

const MAIL = 'mailto:mart@mdi.ac.in?subject=Sponsoring%20MART%20Mela%202027'

const base = import.meta.env.BASE_URL

// Figures, ideas and packages below come from MART's own sponsorship deck, MART Mela 4.0.
const IDEAS: [string, string, string][] = [
  ['Energy drinks and beverages', 'Own the arena', 'Put your name on laser tag and the arcade, with sampling and refuel stations.'],
  ['Banks and fintech', 'Run the payments', 'Account and card kiosks, UPI cashback at every stall, and spin-to-win for sign-ups.'],
  ['Cars and bikes', 'Park at the gate', 'A vehicle on display, test-ride sign-ups and a racing challenge.'],
  ['Apparel and lifestyle', 'Drop a collection', 'Limited merch with MDI and your brand on it, sold through MART during and after the Mela.'],
  ['Food and delivery apps', 'Take the food court', 'Branded counters, app-only offers and order-ahead for the evening rush.'],
  ['Consumer tech', 'Let them try it', 'Gadget demos, student pricing and prizes people will keep using.'],
]

const PACKAGES: [string, string[]][] = [
  ['Title Sponsor', ['"MART Mela 4.0 presented by" your brand', 'The largest logo, on everything', 'Dedicated posts and a reel', 'Your first choice of activity zone', 'A stall in the prime spot', 'Emcee mentions', 'Co-branded MART merchandise']],
  ['Associate Sponsor', ['Logo on posters, banners and standees', 'A dedicated post', 'One activity zone', 'A stall', 'Emcee mentions', 'Co-branded merchandise, if you want it']],
  ['Zone Partner', ['One activity zone, with your logo in it', 'A group post', 'A stall', 'Emcee mentions in your zone']],
  ['Stall Partner', ['A stall to sample, sell or sign people up', 'A group post']],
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
        <Tape className="tape--brand2" words={['MART Mela 4.0', `presented by ${brand}`]} />
        <p className="preview__event">Laser Tag<span>by {brand}</span></p>
      </div>
      <p>Just an example of how it could look.</p>
    </section>
  )
}

export function Sponsors() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Scene clips={['booth', 'wheel']} sign="board" title={['Back', 'the Mela']}>
        <p className="big">The whole campus in one place, in the mood to play, eat and buy. Saturday 16 January 2027.</p>
        <p><a className="btn" href={MAIL}>Email the MART team</a></p>
      </Scene>

      <section className="cause crowd">
        <img src={`${base}img/mela-stalls.jpg`} alt="Students between the stalls at last year's MART Mela" loading="lazy" />
        <h2>1,500+ people expected</h2>
        <p className="big">Over 1,200 students, plus faculty, staff and visitors. It is the first fest on campus after New Year, and nothing else competes with it.</p>
        <p className="big">Last year every laser tag slot went within five minutes of opening, with more than 700 registrations.</p>
      </section>

      <Preview />

      <section className="ways">
        <h2>What you could run</h2>
        <ul>{IDEAS.map(([who, t, d]) => <li key={t}><h3>{t}</h3><p><strong>{who}</strong>{d}</p></li>)}</ul>
      </section>

      <section className="packages">
        <h2>Pick your place</h2>
        <p className="big">Every package is flexible. Tell us your goal, whether that is leads, sales, sampling or being remembered, and we build around it.</p>
        <ul>{PACKAGES.map(([t, gets]) => <li key={t}><h3>{t}</h3><ul>{gets.map((g) => <li key={g}>{g}</li>)}</ul></li>)}</ul>
      </section>

      <section className="close">
        <h2>Stay after the Mela</h2>
        <p className="big">MART runs the campus store and delivers to hostel rooms at night. Your samples can go out with those orders, your product can sit on our shelf, and co-branded merch can sell all year.</p>
        <p className="big">In September 2026 we sold more than 600 UCB T-shirts, customised for MDI, in five days.</p>
        <p className="row"><a className="btn" href={MAIL}>Email the MART team</a><a className="btn btn--ghost" href="#/about">More about MART</a></p>
        <p>Or find us on <a href="https://www.linkedin.com/in/martmdi">LinkedIn</a> and <a href="https://www.instagram.com/m.a.r.t_mdi/">Instagram</a>.</p>
      </section>
      <Shooter on="click" />
    </main>
  )
}
