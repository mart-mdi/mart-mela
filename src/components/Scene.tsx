import type { ReactNode } from 'react'
import { Bulbs } from './Bulbs'
import { Tape } from './Lockdown'
import { Shot } from './Panel'

/**
 * The top of every open tab: another corner of Home's fairground, with its own sign. Fire belongs
 * to Home alone. The sign and the words share one left margin at the bottom, so the footage above
 * stays clear. Clips stop once it scrolls away.
 */
export function Scene({ clips, sign, title, children }: {
  /** two clip names in public/video: left/top, right/bottom */
  clips: [string, string]
  /** neon tubes, a giant strip of tape, or a lit billboard */
  sign: 'neon' | 'strip' | 'board'
  /** one string per line on phones; a single line on desktops, except on the billboard */
  title: string[]
  children: ReactNode
}) {
  return (
    <header className="scene">
      <div className="scene__world" aria-hidden="true">
        {clips.map((c, i) => <Shot key={c} s={{ label: c, video: c, at: `scene__clip scene__clip--${i}` }} order={i} />)}
      </div>
      <Bulbs />
      {sign !== 'strip' && <Tape className="tape--far" />}
      <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>
      <div className="scene__copy">
        <h1 className={`sign sign--${sign}`}>{title.map((w) => <span key={w}>{w} </span>)}</h1>
        <div className="scene__say">{children}</div>
      </div>
    </header>
  )
}
