import { Tape } from '../components/Lockdown'
import { Scene } from '../components/Scene'
import { Shooter } from '../components/Shooter'

// MART facts: https://mdi.ac.in/student-life/student-clubs/activity-clubs/mart
// and https://insideiim.com/m-a-r-t-the-student-run-cooperative-store-mdi-gurgaon-goes-online
const base = import.meta.env.BASE_URL

const WORK: [string, string][] = [
  ['Run the store', 'Snacks, toiletries, stationery and sports gear, on campus and online, delivered to your door at night.'],
  ['Make the merch', 'MDI hoodies, batch T-shirts, mugs, pens and keychains, designed and sold by students and shipped to alumni across India.'],
  ['Settle in new batches', 'Mattresses, blankets and everything else you forget to pack, at prices students can afford.'],
  ['Show up for the big days', 'Merchandise stalls at convocation and the National Alumni Meet, white tees for Holi, scribble T-shirts for the batch that is leaving.'],
  ['Keep campus busy', 'Auctions, online quizzes and hoodie design competitions through the year.'],
]

const FAQ: [string, string][] = [
  ['When and where is it?', 'Saturday 16 January 2027, on the MDI Gurgaon campus.'],
  ['How do I register for an event?', 'On the Register tab, once registration opens. It is locked until then.'],
  ['Which events need registration?', 'We will list them on the Register tab before it opens. Laser tag will be one of them.'],
  ['We are a brand. How do we get involved?', 'The Sponsors tab has the details and how to reach us.'],
]

export function About() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Scene clips={['wheel', 'booth']} words={["Who's", 'MART?']} fit={6}>
        <p className="big">The students who run MDI Gurgaon's campus store. This time, we are throwing a fest.</p>
        <p><a className="btn" href="#/events">See the events</a></p>
      </Scene>

      <section className="lede">
        <p className="shout">For one day the campus turns into a fairground: laser tag, paintball, a bull to fall off, craftspeople at work, food stalls and a stage that runs on fire.</p>
        <p className="big">MART is the Merchandising and Retail Team. MART Mela is on Saturday 16 January 2027.</p>
      </section>

      <section className="rest">
        <h2>What we do the rest of the year</h2>
        {/* each poster sticks, and the next one lands on top of it */}
        <ul className="pile">{WORK.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ul>
      </section>

      <section className="cause">
        <img src={`${base}img/food.jpg`} alt="" loading="lazy" />
        <Tape className="tape--cause" />
        <h2>None of the profit is ours</h2>
        <p className="big">MART is non-profit. What the store makes goes to a social cause at the end of every financial year.</p>
      </section>

      <section className="faq">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <p className="faq__shop">Looking for the shop itself? It is at <a href="https://www.martmdi.com/">martmdi.com</a>, and MART posts at <a href="https://www.instagram.com/m.a.r.t_mdi/">@m.a.r.t_mdi</a>.</p>
      </section>
      <Shooter on="click" />
    </main>
  )
}
