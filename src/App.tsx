import { useEffect, useState } from 'react'
import { Embers } from './components/Embers'
import { FireTitle } from './components/FireTitle'
import { Hud } from './components/Hud'
import { Countdown, Padlock, Tape, useCountdown } from './components/Lockdown'
import { Shot, type ShotData } from './components/Panel'
import { FEST } from './data/events'
import { Bulbs } from './components/Bulbs'
import { Cuts } from './components/Cuts'
import { Grain, useDepth } from './components/Depth'
import { Shooter } from './components/Shooter'

/*
 * One screen, one frame. The fest fills it as a still collage of live footage: every tile is
 * feathered into its neighbours, so it reads as one scene, and only the footage itself moves
 * (plus one slow push on the whole frame). The title burns in a dark well in the middle.
 * Police tape seals it: one strip behind the title, one across the front of it.
 * Opening (CSS, ~4s): radio call, scene powers on, back tape slams, LOCKDOWN stamp hits, title
 * ignites with a flash, front tape whips across it, then the facts and countdown land.
 * Clips are Pexels / Mixkit / Unsplash placeholders (public/video, public/photos SOURCES.txt).
 * Phones get their own composition: four clips as full-width bands, nothing cropped to a strip.
 * Performance: at most 11 clips decode at once (4 on phones), no per-clip filters or blend modes.
 */

const TILES: ShotData[] = [
  { label: 'Giant Wheel', video: 'wheel', at: 't-a' },
  { label: 'Laser Tag', video: 'laser', at: 't-b', focus: '50% 40%' },
  { label: 'Jungle Bouncy', video: 'bouncy', at: 't-c' },
  { label: 'Candy Floss', video: 'candy', at: 't-d', focus: '50% 45%' },
  { label: 'Fire Act', video: 'fire', at: 't-e' },
  { label: 'PS5', video: 'ps5', at: 't-f', focus: '50% 55%' },
  { label: 'Paintball', video: 'paintball', at: 't-g', focus: '50% 35%' },
  { label: 'Face Paint', video: 'facepaint', at: 't-h', focus: '50% 35%' },
  { label: 'Game Stalls', video: 'booth', at: 't-i', focus: '50% 55%' },
  { label: 'Bull Ride', video: 'bull', at: 't-j', focus: '50% 40%' },
  { label: 'VR Games', video: 'vr', at: 't-k', focus: '60% 40%' },
]

const CRAWL = [
  'Giant wheel', 'Laser tag', 'Paintball', 'Jungle bouncy', 'Bull ride', 'VR games', 'PS5 arena',
  'Fire juggler', 'Shadow show', 'Retro musician', 'Caricature artists', 'Lakh bangle maker',
  'Air hockey', 'Cricket bowling machine', 'Balloon shooting', 'Sumo fight', 'Candy floss',
  'Pottery', 'Perfume making', 'Arcade games', 'Face paint', 'Food stalls', 'Unicycle', 'Stilt walker', 'A gorilla and a panda on the loose',
].map((x) => `${x}  ◆  `).join('')

// the opening plays once per visit; coming back to Home from another tab skips it
let played = false

export default function App() {
  const t = useCountdown(FEST.opensAt)
  const [again] = useState(played)
  useEffect(() => { played = true }, [])
  useDepth()

  return (
    <main id="main" tabIndex={-1} className={`stage${t.done ? ' stage--open' : ''}${again ? ' stage--again' : ''}`}>
      <div className="world" aria-hidden="true">
        <div className="world__push">
          {TILES.map((s, i) => <Shot key={s.at} s={s} order={i} />)}
        </div>
        <div className="grade" />
        {/* two fairground spotlights swinging up from behind the stalls */}
        <div className="beams"><span className="beam beam--l" /><span className="beam beam--r" /></div>
        <div className="sweep" />
      </div>

      <Bulbs />

      <Tape className="tape--back" />

      <section className="hero">
        <Embers />
        <div className="title">
          <FireTitle words={['MART', 'MELA']} lit={again} />
          {/* the strip across the foot of the title: the whole thing is sealed, name included */}
          <Tape className="tape--front" />
        </div>
        <p className="hero__facts"><span>{FEST.date}</span><span>{FEST.venue}</span></p>
        <Countdown t={t} />
        <p className="hero__go">
          <a className="btn" href="#/events">See what's inside</a>
          <a className="btn btn--ghost" href="#/register"><Padlock className="btn__lock" />Registration</a>
        </p>
      </section>

      <Hud done={t.done} />

      {/* a news crawl along the bottom: everything waiting inside the tape */}
      <div className="crawl" aria-hidden="true">
        <span className="crawl__tag">Inside the tape</span>
        <div className="crawl__run"><p>{CRAWL}</p><p>{CRAWL}</p></div>
      </div>

      <Shooter />
      <Cuts />
      <div className="flash" aria-hidden="true" />
      {/* an anamorphic lens streak across the frame as the title catches */}
      <div className="flare" aria-hidden="true"><span /></div>
      {/* warm light leaking in at the corners */}
      <div className="leak" aria-hidden="true"><span className="leak__a" /><span className="leak__b" /></div>
      <Grain />
      <p className="slam" aria-hidden="true"><span>Lockdown</span></p>
      <p className="radio" aria-hidden="true">All units — MDI Gurgaon — seal it off</p>

      <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>

      {/* flame filter for the no-WebGL fallback title (static: an animated SVG filter repaints every frame) */}
      <svg className="defs" aria-hidden="true" width="0" height="0">
        <filter id="flame" x="-20%" y="-60%" width="140%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045 0.014" numOctaves="3" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="70" xChannelSelector="R" yChannelSelector="G" result="licks" />
          <feGaussianBlur in="licks" stdDeviation="3.2" />
        </filter>
      </svg>
    </main>
  )
}
