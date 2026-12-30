import { FEST } from '../data/events'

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
      <header className="top top--photo">
        <img src={`${base}cuts/wheel.jpg`} alt="" />
        <h1>The campus shop is throwing a fest</h1>
      </header>

      <section className="lede">
        <p className="big">MART is the Merchandising and Retail Team at MDI Gurgaon: the students who run the campus co-operative store.</p>
        <p>MART Mela is our fest. For one day the campus turns into a fairground, with laser tag, paintball, a bull to fall off, craftspeople at work, food stalls and a stage that runs on fire. It happens on {FEST.date.replace('Sat', 'Saturday').replace('Jan', 'January')}.</p>
        <p><a className="btn" href="#/events">See the events</a></p>
      </section>

      <section className="work">
        <h2>What we do the rest of the year</h2>
        <dl>{WORK.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
      </section>

      <section className="cause">
        <h2>None of the profit is ours</h2>
        <p>MART is non-profit. What the store makes goes to a social cause at the end of every financial year.</p>
      </section>

      <figure className="wide-photo"><img src={`${base}img/food.jpg`} alt="" loading="lazy" /></figure>

      <section className="faq">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <p className="faq__shop">Looking for the shop itself? It is at <a href="https://www.martmdi.com/">martmdi.com</a>, and MART posts at <a href="https://www.instagram.com/m.a.r.t_mdi/">@m.a.r.t_mdi</a>.</p>
      </section>
    </main>
  )
}
