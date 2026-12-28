import { useEffect, useState } from 'react'
import '@fontsource/rye/400'
import '@fontsource/baloo-2/400'
import '@fontsource/baloo-2/700'
import '@fontsource/baloo-2/800'
import './circus.css'
import { Faq } from './Faq'
import { Games } from './Games'
import { Home } from './Home'
import { Pass } from './Pass'

const NAV = [
  ['#/zones', 'Zones'],
  ['#/games', 'Games'],
  ['#/pass', 'Get pass'],
  ['#/faq', 'FAQ'],
] as const

const TITLES: Record<string, string> = {
  '#/games': 'Pick your acts · MART Mela',
  '#/pass': 'Get your ticket · MART Mela',
  '#/faq': 'FAQ · MART Mela',
}

const FIRST_TITLE = document.title

function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function Circus() {
  const route = useRoute()

  useEffect(() => {
    document.title = TITLES[route] ?? FIRST_TITLE
    if (route === '#/zones') document.getElementById('zones')?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [route])

  return (
    <>
      <div className="awning" aria-hidden="true" />
      <header className="top wrap">
        <a className="logo" href="#/home">MART MELA</a>
        <nav aria-label="Main">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} aria-current={route === href ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
      </header>
      <main className="wrap">
        {route === '#/games' ? <Games /> : route === '#/pass' ? <Pass /> : route === '#/faq' ? <Faq /> : <Home />}
      </main>
    </>
  )
}
