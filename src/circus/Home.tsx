import { FEST } from '../data/events'
import { ZONES } from '../data/site'
import { Icon } from './icons'

export function Home() {
  return (
    <>
      <section className="hero">
        <h1>Mart Mela</h1>
        <p>Roll up! MDI Gurgaon's annual flea market is in town</p>
        <p className="hero__facts">{FEST.date} <span aria-hidden="true">•</span> {FEST.venue}</p>
        <div className="hero__go">
          <a className="btn" href="#/games">Register for games</a>
          <a className="btn btn--teal" href="#/pass">Get your entry ticket</a>
        </div>
      </section>

      <section id="zones" aria-labelledby="zones-h">
        <h2 id="zones-h" className="zones__h">Zones</h2>
        <ul className="zones">
          {ZONES.map((z) => (
            <li className="zone" key={z.key}>
              <Icon k={z.key} />
              <div><h3>{z.name}</h3><p>{z.blurb}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <ol className="steps card">
        <li>Choose your acts</li>
        <li>Pick a time slot</li>
        <li>Show your pass at the stall</li>
      </ol>
    </>
  )
}
