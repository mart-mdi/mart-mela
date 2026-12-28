import { EVENTS, FEST } from '../data/events'
import { REGISTRATION_LIVE } from '../lib/registration'

// Only facts MART has confirmed. Prices, timings and refunds go here once decided.
const QA: [string, string][] = [
  ['When and where is it?', `${FEST.date}, at ${FEST.venue}.`],
  ['How do I register for games?', `Choose your games, pick a time slot and fill in your details on the Games page.${REGISTRATION_LIVE ? '' : ' Registration is not open yet.'}`],
  ['Do I need an entry ticket too?', 'The Get pass page is for your entry ticket. Game slots are booked separately on the Games page.'],
  ["What's on?", `${EVENTS.map((e) => e.name).join(' · ')}`],
]

export function Faq() {
  return (
    <>
      <h1 className="page">FAQ</h1>
      <section className="card faq">
        {QA.map(([q, a]) => <div key={q}><h2>{q}</h2><p>{a}</p></div>)}
      </section>
    </>
  )
}
