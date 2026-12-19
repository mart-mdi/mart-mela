import { Embers } from './components/Embers'
import { Countdown, Padlock, Tape, useCountdown } from './components/Lockdown'
import { Shot, type ShotData } from './components/Panel'
import { FEST } from './data/events'

/*
 * One screen, one scene. The whole fest drifts past behind the title as a single panorama:
 * clips feathered into each other, two bands tracking left at different speeds, one grade over
 * all of it. MART MELA burns on top, taped off until the day.
 * Clips and photos are Mixkit / Unsplash placeholders (public/video, public/photos SOURCES.txt).
 */

const TOP: ShotData[] = [
  { video: 'wheel', small: true },
  { video: 'laser' },
  { video: 'fire', small: true },
  { video: 'vr', focus: '60% 40%' },
  { photo: 'bouncy' },
  { video: 'food' },
  { video: 'balloons' },
]
const BOTTOM: ShotData[] = [
  { video: 'paintball' },
  { video: 'candy' },
  { photo: 'bull', focus: '50% 55%' },
  { video: 'ps5' },
  { video: 'fair' },
  { photo: 'sumo', focus: '50% 40%' },
  { video: 'caricature' },
  { video: 'facepaint', focus: '50% 35%' },
]

function Band({ shots, className }: { shots: ShotData[]; className: string }) {
  // two copies so the track can loop without a seam
  return (
    <div className={`band ${className}`} aria-hidden="true">
      <div className="band__track">
        {[...shots, ...shots].map((s, i) => <Shot key={i} s={s} />)}
      </div>
    </div>
  )
}

export default function App() {
  const t = useCountdown(FEST.opensAt)

  return (
    <main className={`stage${t.done ? ' stage--open' : ''}`}>
      <div className="world">
        <Band shots={TOP} className="band--top" />
        <Band shots={BOTTOM} className="band--bottom" />
        <div className="grade" aria-hidden="true" />
      </div>

      <Tape className="tape--a" />
      <Tape className="tape--b" reverse />

      <section className="hero" aria-labelledby="title">
        <Embers />
        <h1 id="title" className="title">
          <span className="sr-only">MART Mela</span>
          <span className="title__fire" aria-hidden="true"><span className="w">MART</span> <span className="w">MELA</span></span>
          <span className="title__core" aria-hidden="true"><span className="w">MART</span> <span className="w">MELA</span></span>
        </h1>
        <p className="hero__facts">
          <span>17.01.2027</span>
          <span>{FEST.venue}</span>
        </p>
        <Countdown t={t} />
        <p className="hero__note"><Padlock className="hero__lock" />{t.done ? 'The gates are open.' : 'Locked down until the day.'}</p>
      </section>

      <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>

      <svg className="defs" aria-hidden="true" width="0" height="0">
        <filter id="flame" x="-20%" y="-60%" width="140%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045 0.014" numOctaves="3" seed="7" result="noise">
            <animate attributeName="baseFrequency" dur="1.6s" repeatCount="indefinite"
              values="0.045 0.014; 0.05 0.022; 0.04 0.017; 0.045 0.014" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="70" xChannelSelector="R" yChannelSelector="G" result="licks" />
          <feGaussianBlur in="licks" stdDeviation="3.2" />
        </filter>
      </svg>
    </main>
  )
}
