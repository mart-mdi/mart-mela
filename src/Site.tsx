import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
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

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)

const TABS = [
  { to: '#/about', name: 'About', title: 'About us · MART Mela', page: <About />,
    icon: icon(<><circle cx="9" cy="8" r="3.3" /><path d="M2.8 20c.4-4 2.8-6 6.2-6s5.8 2 6.2 6" /><path d="M15.5 5.2a3.3 3.3 0 0 1 0 5.8M18 14.5c1.9.9 3 2.7 3.2 5.5" /></>) },
  { to: '#/events', name: 'Events', title: 'Events · MART Mela', page: <Events />,
    icon: icon(<><circle cx="12" cy="10.5" r="7" /><circle cx="12" cy="10.5" r="1.5" /><path d="M12 3.5v5.5M12 12v5.5M5 10.5h5.5M13.5 10.5H19M9.5 17 7 21.5h10L14.5 17" /></>) },
  { to: '#/', name: 'Home', title: 'MART Mela · 16 Jan 2027 · MDI Gurgaon', page: <Home />,
    icon: icon(<><path d="M12 3v3M3.5 11 12 6l8.5 5" /><path d="M5 11v9h14v-9" /><path d="M9.5 20c0-4 1-6.5 2.5-9 1.5 2.5 2.5 5 2.5 9" /></>) },
  { to: '#/sponsors', name: 'Sponsors', title: 'Sponsor the Mela · MART Mela', page: <Sponsors />,
    icon: icon(<><path d="M4 10v4h3.5L16 18.5v-13L7.5 10z" /><path d="M19 9.5a4 4 0 0 1 0 5M8 14.5 9.5 20h2.5l-1.2-4" /></>) },
  { to: '#/register', name: 'Register', title: 'Registration · MART Mela', page: <Register />,
    icon: icon(<><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M12 14.5v2.5" /></>) },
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

// the fire under the Home button: three tongues that lick out of step
const Flames = () => (
  <svg className="flames" viewBox="0 0 100 100" aria-hidden="true">
    <path className="flames__a" fill="#ff3b1f" d="M50 100C18 100 6 78 12 56c3-11 10-14 10-28 9 5 12 12 13 19C39 34 42 18 54 4c0 16 5 22 11 31 3-4 4-9 3-15 13 12 22 27 21 45-1 22-15 35-39 35z" />
    <path className="flames__b" fill="#ff8a1f" d="M50 100c-24 0-33-16-29-33 2-9 9-13 10-24 8 5 10 11 11 17 3-12 5-20 13-31 1 13 6 18 11 26 3-3 4-6 4-11 8 9 12 19 11 29-2 17-12 27-31 27z" />
    <path className="flames__c" fill="#ffd52e" d="M50 100c-17 0-23-11-20-23 2-7 7-10 8-18 6 4 8 8 8 13 3-8 5-14 9-20 2 10 5 13 9 19 2-2 3-4 3-7 5 6 7 12 6 18-2 11-9 18-23 18z" />
  </svg>
)

export default function Site() {
  const [tab, setTab] = useState(find)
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

  return (
    <>
      <nav className="tabs" aria-label="Main">
        <a className="tabs__logo" href="#/" tabIndex={-1} aria-hidden="true">MART Mela</a>
        {TABS.map((t) => (
          <a key={t.to} className={`tabs__tab${t === HOME ? ' tabs__tab--home' : ''}`} href={t.to} aria-current={t === tab || (t.to === '#/register' && BEHIND.some((b) => b === tab)) ? 'page' : undefined}>{t === HOME ? <i className="torch"><Flames /><b>{t.icon}</b></i> : t.icon}<span>{t.name}</span></a>
        ))}
        <p className="tabs__date" aria-hidden="true">Sat 16 Jan 2027</p>
      </nav>
      <Suspense fallback={<main id="main" className="stage" />}>{tab.page}</Suspense>
    </>
  )
}
