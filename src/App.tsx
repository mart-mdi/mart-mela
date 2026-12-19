import { Embers } from './components/Embers'
import { FireTitle } from './components/FireTitle'
import { Hud } from './components/Hud'
import { Countdown, Tape, useCountdown } from './components/Lockdown'
import { Shot, type ShotData } from './components/Panel'
import { Searchlight } from './components/Searchlight'
import { FEST } from './data/events'

/*
 * One screen, one scene. The whole fest fills the frame as three bands of footage feathered
 * into each other and drifting slowly, under one grade. A helicopter searchlight sweeps it,
 * a CCTV overlay watches it, police tape seals it, and MART MELA burns on top.
 * Opening (CSS timeline, ~3.5s): radio call, scene powers on, tapes slam, LOCKDOWN stamp hits,
 * then the title ignites.
 * Clips and photos are Mixkit / Unsplash placeholders (public/video, public/photos SOURCES.txt).
 */

const BANDS: ShotData[][] = [
  [
    { label: 'Giant Wheel', video: 'wheel' },
    { label: 'Laser Tag', video: 'laser', focus: '50% 40%' },
    { label: 'Candy Floss', video: 'candy', focus: '50% 45%' },
    { label: 'Jungle Bouncy', video: 'bouncy' },
    { label: 'VR Games', video: 'vr', focus: '60% 40%' },
  ],
  [
    { label: 'Fire Act', video: 'fire' },
    { label: 'Balloon Shooting', video: 'balloons' },
    { label: 'Bull Ride', video: 'bull', focus: '50% 40%' },
    { label: 'PS5', video: 'ps5', focus: '50% 55%' },
    { label: 'Air Hockey', video: 'hockey' },
  ],
  [
    { label: 'Paintball', video: 'paintball', focus: '50% 35%' },
    { label: 'Face Paint', video: 'facepaint', focus: '50% 35%' },
    { label: 'Sumo Fight', photo: 'sumo', focus: '50% 40%' },
    { label: 'Food Stalls', video: 'food' },
    { label: 'The Mela', video: 'fair' },
  ],
]

function Band({ shots, i }: { shots: ShotData[]; i: number }) {
  // two copies so the track loops without a seam
  return (
    <div className={`band band--${i}`} aria-hidden="true">
      <div className="band__track">
        {[...shots, ...shots].map((s, k) => <Shot key={k} s={s} />)}
      </div>
    </div>
  )
}

export default function App() {
  const t = useCountdown(FEST.opensAt)

  return (
    <main className={`stage${t.done ? ' stage--open' : ''}`}>
      <div className="world">
        {BANDS.map((b, i) => <Band key={i} shots={b} i={i} />)}
        <div className="grade" aria-hidden="true" />
      </div>

      <Searchlight />

      {/* two tapes crossed in an X behind the title: the door is sealed */}
      <Tape className="tape--a" />
      <Tape className="tape--b" reverse />

      <section className="hero">
        <Embers />
        <FireTitle words={['MART', 'MELA']} />
        <p className="hero__facts">{FEST.date} · {FEST.venue}</p>
        <Countdown t={t} />
      </section>

      <Hud done={t.done} />

      <p className="slam" aria-hidden="true"><span>Lockdown</span></p>
      <p className="radio" aria-hidden="true">All units — MDI Gurgaon — seal it off</p>

      <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>

      {/* flame filter for the no-WebGL fallback title */}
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
