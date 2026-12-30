import { Tape } from '../components/Lockdown'
import { Mascot, type MascotName } from '../components/Mascot'
import { Scene } from '../components/Scene'

// MART facts: https://mdi.ac.in/student-life/student-clubs/activity-clubs/mart
// and https://insideiim.com/m-a-r-t-the-student-run-cooperative-store-mdi-gurgaon-goes-online
// Mela figures and last year's photos: MART's own sponsorship deck, MART Mela 4.0
const base = import.meta.env.BASE_URL

const WORK: [string, string, MascotName][] = [
  ['Run the store', 'Snacks, toiletries, stationery and sports gear, on campus and online, delivered to your door at night.', 'bag'],
  ['Make the merch', 'Hoodies, tees, mugs and more: over 40 designs of our own, and more than 2,000 pieces sold in a single year, to students and to alumni across India.', 'hoodie'],
  ['Settle in new batches', 'Mattresses, blankets and everything else you forget to pack, at prices students can afford.', 'bed'],
  ['Show up for the big days', 'Merchandise stalls at convocation and the National Alumni Meet, white tees for Holi, scribble T-shirts for the batch that is leaving.', 'cap'],
  ['Keep campus busy', 'Auctions, online quizzes and hoodie design competitions through the year.', 'gavel'],
]

const LAST_YEAR: [string, string][] = [
  ['mela-stalls', 'The stalls, outside the library'],
  ['mela-squad', 'Laser tag, armed and ready'],
  ['mela-stilts', 'He walked around like this'],
  ['mela-jenga', 'Giant Jenga, seconds before'],
  ['mela-photobooth', 'The photo booth crowd'],
  ['mela-arena', 'The neon laser tag arena'],
]

const FAQ: [string, string][] = [
  ['When and where is it?', 'Saturday 16 January 2027, on the MDI Gurgaon campus.'],
  ['How do I register for an event?', 'On the Register tab, once registration opens. It is locked until then.'],
  ['Which events need registration?', 'We will list them on the Register tab before it opens. Laser tag will be one of them.'],
  ['We are a brand. How do we get involved?', 'The Sponsors tab has the details and how to reach us.'],
]

/** Sticky posters let go by height, so a taller one would slide away before the last one lands. Same height, same moment. */
function evenOut(ul: HTMLUListElement | null) {
  if (!ul) return
  let width = 0
  const fit = () => {
    ul.style.removeProperty('--tallest')
    ul.style.setProperty('--tallest', `${Math.max(...[...ul.children].map((li) => (li as HTMLElement).offsetHeight))}px`)
  }
  const ro = new ResizeObserver(() => { if (ul.offsetWidth !== width) { width = ul.offsetWidth; fit() } })
  ro.observe(ul)
  void document.fonts.ready.then(fit)
  return () => ro.disconnect()
}

export function About() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Scene clips={['wheel', 'booth']} sign="neon" title={["Who's", 'MART?']}>
        <p className="big">The students who run MDI Gurgaon's campus store. This time, we are throwing a fest.</p>
        <p><a className="btn" href="#/events">See the events</a></p>
      </Scene>

      <section className="lede">
        <p className="shout">For one day the campus turns into a fairground: laser tag, paintball, a bull to fall off, craftspeople at work, food stalls and a stage that runs on fire.</p>
        <p className="big">MART Mela is back for its fourth year, this time as a winter carnival. It is on Saturday 16 January 2027, the first fest on campus after New Year.</p>
      </section>

      <section className="lastyear">
        <h2>Last year, for real</h2>
        <p className="big">Every laser tag slot went within five minutes of opening. More than 700 people signed up.</p>
        <ul className="snaps">{LAST_YEAR.map(([f, t]) => <li key={f}><img src={`${base}img/${f}.jpg`} alt="" loading="lazy" /><p>{t}</p></li>)}</ul>
      </section>

      <section className="rest">
        <h2>What we do the rest of the year</h2>
        <p className="big">MART is MDI's Merchandising and Retailing Team: 41 students who run a real business between classes.</p>
        <img className="crew" src={`${base}img/mela-team.jpg`} alt="The MART team at last year's Mela" loading="lazy" />
        {/* each poster sticks, and the next one lands on top of it */}
        <ul className="pile" ref={evenOut}>{WORK.map(([t, d, who]) => <li key={t}><h3>{t}</h3><Mascot name={who} /><p>{d}</p></li>)}</ul>
      </section>

      <section className="cause">
        <img src={`${base}img/food.jpg`} alt="" loading="lazy" />
        <Tape className="tape--cause" />
        <h2>None of the profit is ours</h2>
        <p className="big">MART is non-profit. What the store makes goes to a social cause at the end of every financial year. We also pack festive boxes for the housekeeping, security and support staff who keep MDI running.</p>
      </section>

      <section className="faq">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <p className="faq__shop">Looking for the shop itself? It is at <a href="https://www.martmdi.com/">martmdi.com</a>, and MART posts at <a href="https://www.instagram.com/m.a.r.t_mdi/">@m.a.r.t_mdi</a>.</p>
      </section>
    </main>
  )
}
