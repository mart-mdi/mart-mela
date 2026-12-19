import { Countdown, Padlock, Tape, useCountdown } from './components/Lockdown'
import { Panel, type PanelData } from './components/Panel'
import { FEST } from './data/events'

/*
 * One screen. A key-art collage of the fest, the panels moving footage of the events, all of it
 * taped off until the day. Clips and photos are Mixkit / Unsplash placeholders
 * (public/video/SOURCES.txt, public/photos/SOURCES.txt) until MART sends its own.
 */

const PANELS: PanelData[] = [
  { area: 'wheel', label: 'Giant Wheel', video: 'wheel', small: true },
  { area: 'laser', label: 'Laser Tag', video: 'laser', sealed: true },
  { area: 'paint', label: 'Paintball', video: 'paintball' },
  { area: 'fire', label: 'Fire Act', video: 'fire', small: true },
  { area: 'bull', label: 'Bull Ride', photo: 'bull', focus: '50% 55%', sealed: true, drift: 'r' },
  { area: 'bouncy', label: 'Jungle Bouncy', photo: 'bouncy', drift: 'l' },
  { area: 'vr', label: 'VR Games', video: 'vr' },
  { area: 'candy', label: 'Candy Floss', video: 'candy' },
  { area: 'sumo', label: 'Sumo Fight', photo: 'sumo', focus: '50% 40%', drift: 'r' },
  { area: 'food', label: 'Food Stalls', video: 'food' },
  { area: 'ps5', label: 'PS5', video: 'ps5', sealed: true },
  { area: 'balloon', label: 'Balloon Shooting', video: 'balloons' },
  { area: 'cari', label: 'Caricature', video: 'caricature' },
  { area: 'face', label: 'Face Paint', video: 'facepaint', sealed: true },
  { area: 'fair', label: 'The Mela', video: 'fair' },
]

export default function App() {
  const t = useCountdown(FEST.opensAt)

  return (
    <main className={`stage${t.done ? ' stage--open' : ''}`}>
      <h1 className="sr-only">MART Mela, {FEST.date}, {FEST.venue}. Locked until the day.</h1>

      <div className="collage">
        {PANELS.map((p, i) => <Panel key={p.area} p={p} i={i} />)}

        <section className="panel panel--logo" style={{ gridArea: 'logo' }} aria-label="Countdown">
          <Padlock className="logo__lock" />
          <p className="logo" aria-hidden="true">
            <span className="logo__mart">MART</span>
            <span className="logo__mela">Mela</span>
          </p>
          <p className="logo__facts">
            <span>17.01.2027</span>
            <span>{FEST.venue}</span>
          </p>
          <Countdown t={t} />
          <p className="logo__note">
            {t.done ? 'The gates are open.' : 'Everything here is sealed until the day.'}
          </p>
        </section>
      </div>

      <Tape className="tape--a" />
      <Tape className="tape--b" reverse />
      <Tape className="tape--c" />

      <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>
      <div className="bars" aria-hidden="true" />
    </main>
  )
}
