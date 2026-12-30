import { Padlock, Tape } from '../components/Lockdown'

/** Locked until MART opens registration: a stall with its shutter down. */
export function Register() {
  return (
    <main id="main" tabIndex={-1} className="page page--register">
      <div className="shutter">
        <Tape className="tape--x1" />
        <Tape className="tape--x2" />
        <Padlock className="shutter__lock" />
        <h1>Registration is locked</h1>
        <p>It opens here, before the Mela. Popular events fill up in minutes, so keep this page handy.</p>
        <p><a className="btn" href="#/events">Choose your events</a></p>
      </div>
      <section className="steps">
        <h2>How it will work</h2>
        <ol>
          <li><strong>Sign in early.</strong> Do it before opening time, so all you have left to do is tap.</li>
          <li><strong>Pick your event.</strong> If it is full, you join the waiting list.</li>
          <li><strong>Show your pass.</strong> It lives on your phone. Bring it to the event.</li>
        </ol>
        <p className="team">On the MART team? <a href="#/book">Test the booking demo</a></p>
      </section>
    </main>
  )
}
