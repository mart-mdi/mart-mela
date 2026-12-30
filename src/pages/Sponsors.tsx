const base = import.meta.env.BASE_URL
const MAIL = 'mailto:mart@mdi.ac.in?subject=Sponsoring%20MART%20Mela%202027'

// Ways to take part are starting points for a conversation, not confirmed packages.
const WAYS: [string, string][] = [
  ['Put your name on an event', 'Laser tag, the bull ride, the night stage: pick one and it carries your brand all day.'],
  ['Run a stall', 'Sell, sample or demo in the middle of the crowd.'],
  ['Be on the website', 'Students come here to see the line-up and to register, so they see you before the day too.'],
  ['Give away something good', 'Prizes, vouchers and goodies for the people who win, or the ones who fall off the bull.'],
]

export function Sponsors() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <header className="top top--photo">
        <img src={`${base}img/crowd.jpg`} alt="" />
        <h1>Put your brand in the middle of the mela</h1>
      </header>

      <section className="lede">
        <p className="big">MART Mela brings MDI Gurgaon's students to one place, for one day, on Saturday 16 January 2027.</p>
        <p>They turn up for it. Last time, laser tag alone drew hundreds of registrations within minutes of opening.</p>
        <p><a className="btn" href={MAIL}>Email the MART team</a></p>
      </section>

      <section className="work">
        <h2>Ways to be part of it</h2>
        <dl>{WAYS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <p className="work__note">Have something else in mind? Tell us. We shape each partnership with the brand.</p>
      </section>

      <section className="cause">
        <h2>You'd be working with shopkeepers</h2>
        <p>MART runs MDI Gurgaon's student store all year: buying, stock, accounts and merchandise. We are non-profit, and what the store makes goes to a social cause.</p>
        <p><a className="btn btn--ink" href="#/about">More about MART</a></p>
      </section>
    </main>
  )
}
