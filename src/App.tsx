import { Countdown, Padlock, Tape, useCountdown } from './components/Lockdown'
import { FEST } from './data/events'

/*
 * One screen. A key-art collage of the fest, every panel a real photo, all of it taped off
 * until the day. Photos are Unsplash placeholders (public/photos/SOURCES.txt) until MART
 * sends its own.
 */

interface Panel {
  area: string
  photo: string
  label: string
  focus?: string // object-position
  sealed?: boolean
  drift?: 'l' | 'r' | 'u' | 'd'
}

const PANELS: Panel[] = [
  { area: 'wheel', photo: 'wheel', label: 'Giant Wheel', focus: '50% 40%', drift: 'u' },
  { area: 'laser', photo: 'laser', label: 'Laser Tag', sealed: true, drift: 'l' },
  { area: 'paint', photo: 'paintball', label: 'Paintball', focus: '55% 40%', drift: 'r' },
  { area: 'fire', photo: 'fire', label: 'Fire Act', focus: '50% 45%', drift: 'd' },
  { area: 'bull', photo: 'bull', label: 'Bull Ride', focus: '50% 55%', sealed: true, drift: 'r' },
  { area: 'bouncy', photo: 'bouncy', label: 'Jungle Bouncy', drift: 'l' },
  { area: 'vr', photo: 'vr', label: 'VR Games', focus: '60% 30%', drift: 'u' },
  { area: 'candy', photo: 'candy', label: 'Candy Floss', drift: 'd' },
  { area: 'sumo', photo: 'sumo', label: 'Sumo Fight', focus: '50% 40%', drift: 'r' },
  { area: 'food', photo: 'food', label: 'Food Stalls', drift: 'l' },
  { area: 'ps5', photo: 'ps5', label: 'PS5', sealed: true, drift: 'u' },
  { area: 'balloon', photo: 'balloons', label: 'Balloon Shooting', focus: '40% 50%', drift: 'd' },
  { area: 'cari', photo: 'caricature', label: 'Caricature', drift: 'r' },
  { area: 'face', photo: 'facepaint', label: 'Face Paint', focus: '50% 35%', sealed: true, drift: 'u' },
  { area: 'fair', photo: 'fairnight', label: 'The Mela', drift: 'l' },
]

const photo = (name: string) => `${import.meta.env.BASE_URL}photos/${name}.webp`

export default function App() {
  const t = useCountdown(FEST.opensAt)

  return (
    <main className={`stage${t.done ? ' stage--open' : ''}`}>
      <h1 className="sr-only">MART Mela, {FEST.date}, {FEST.venue}. Locked until the day.</h1>

      <div className="collage">
        {PANELS.map((p, i) => (
          <figure
            key={p.area}
            className={`panel panel--${p.area} drift-${p.drift ?? 'u'}`}
            style={{ gridArea: p.area, ['--i' as string]: i }}
          >
            <img src={photo(p.photo)} alt="" loading={i < 6 ? 'eager' : 'lazy'} decoding="async"
              style={{ objectPosition: p.focus }} />
            <figcaption className="panel__label">{p.label}</figcaption>
            {p.sealed && <span className="stamp" aria-hidden="true">Sealed</span>}
          </figure>
        ))}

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
