import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Marquee } from './components/Marquee'
import { More } from './components/More'
import { About } from './pages/About'
import { Events } from './pages/Events'
import { Register } from './pages/Register'
import { Sponsors } from './pages/Sponsors'

/*
 * Five tabs on hash routes (GitHub Pages has no server routing). Home is the lockdown screen and
 * carries all the video and WebGL, so it loads on its own; the other four are light pages.
 * The bar sits at the bottom on every screen: Home burns in the middle, two tabs either side.
 */
const Home = lazy(() => import('./App'))
const Book = lazy(() => import('./pages/Book'))
const Desk = lazy(() => import('./pages/Desk'))
const Strip = lazy(() => import('./booking/Strip')) // only for phones where someone is signed in

const TABS = [
  { to: '#/about', name: 'About', clip: 'booth', focus: '70% 50%', title: 'About us · MART Mela', page: <About /> },
  { to: '#/events', name: 'Events', clip: 'fire', focus: '62% 60%', title: 'Events · MART Mela', page: <Events /> },
  { to: '#/', name: 'Home', clip: 'wheel', focus: '50% 45%', title: 'MART Mela · 16 Jan 2027 · MDI Gurgaon', page: <Home /> },
  { to: '#/sponsors', name: 'Sponsors', clip: 'candy', focus: '50% 30%', title: 'Sponsor the Mela · MART Mela', page: <Sponsors /> },
  { to: '#/register', name: 'Register', clip: 'paintball', focus: '72% 45%', title: 'Registration · MART Mela', page: <Register /> },
]

const HOME = TABS[2]

// Behind Register, not in the tab bar. While registration is locked these are the MART team's demo.
const BEHIND = [
  { to: '#/book', title: 'Book your slots · MART Mela', page: <Book /> },
  { to: '#/desk', title: 'MART desk · MART Mela', page: <Desk /> },
]

const find = () => {
  const at = location.hash.split('?')[0]
  return [...TABS, ...BEHIND].find((t) => t.to === at) ?? HOME
}

export default function Site() {
  const [tab, setTab] = useState(find)
  const [member, setMember] = useState(() => localStorage.getItem('mela-live') === '1')
  useEffect(() => {
    const on = () => setMember(localStorage.getItem('mela-live') === '1')
    window.addEventListener('mela-live', on)
    return () => window.removeEventListener('mela-live', on)
  }, [])
  const first = useRef(true)
  const shown = useRef(tab)

  // The next tab slides over the last one from its own side of the tab bar. A tap mid-slide skips
  // ahead to the newest tab. Without View Transitions, or with reduced motion, it just swaps.
  useEffect(() => {
    const order = [...TABS, ...BEHIND]
    const on = () => {
      const next = find()
      if (next === shown.current) return
      const back = order.indexOf(next) < order.indexOf(shown.current)
      shown.current = next
      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setTab(next); return }
      document.documentElement.dataset.go = back ? 'back' : 'on'
      // a skipped slide rejects `ready`; the tab has still changed, so there is nothing to handle
      document.startViewTransition(() => flushSync(() => setTab(next))).ready.catch(() => {})
    }
    void import('./App') // Home loads on its own: have it ready before someone slides back to it
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    document.title = tab.title
    if (first.current) { first.current = false; return }
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [tab])

  const at = TABS.findIndex((t) => t === tab) // -1 for the pages behind Register

  return (
    <>
      {/* the desk is its own app, with its own bar */}
      {tab.to !== '#/desk' && <nav className="tabs" aria-label="Main">
        <a className="tabs__logo" href="#/" tabIndex={-1} aria-hidden="true">MART Mela</a>
        <Marquee tabs={TABS} current={at < 0 ? TABS.length - 1 : at} />
        <p className="tabs__date" aria-hidden="true">Sat 16 Jan 2027</p>
      </nav>}
      {at >= 0 && <More key={tab.to} side={at < 2 ? 'right' : 'left'} />}
      {member && tab.to !== '#/desk' && <Suspense><Strip /></Suspense>}
      <Suspense fallback={<main id="main" className="stage" />}>{tab.page}</Suspense>
    </>
  )
}
