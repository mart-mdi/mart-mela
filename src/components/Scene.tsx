import type { ReactNode } from 'react'
import { Bulbs } from './Bulbs'
import { FireTitle } from './FireTitle'
import { Tape } from './Lockdown'
import { Shot } from './Panel'

/**
 * The top of every open tab: another corner of Home's fairground. Live footage, bulbs, police
 * lights, tape and a burning title. Clips and fire stop once it scrolls away.
 */
export function Scene({ clips, words, label, fit, children }: {
  /** two clip names in public/video: left/top, right/bottom */
  clips: [string, string]
  words: string[]
  /** the heading as screen readers hear it, when the burning words alone are not enough */
  label?: string
  /** letters in the longest stacked word: sizes the title on phones */
  fit: number
  children: ReactNode
}) {
  return (
    <header className="scene">
      <div className="scene__world" aria-hidden="true">
        {clips.map((c, i) => <Shot key={c} s={{ label: c, video: c, at: `scene__clip scene__clip--${i}` }} order={i} />)}
      </div>
      <Bulbs />
      <Tape className="tape--far" />
      <div className="siren" aria-hidden="true"><span className="siren__red" /><span className="siren__blue" /></div>
      <div className="scene__copy">
        <div className="title" style={{ ['--fit' as string]: fit }}>
          <FireTitle words={words} label={label} lit cool />
          <Tape className="tape--foot" />
        </div>
        <div className="scene__say">{children}</div>
      </div>
    </header>
  )
}
