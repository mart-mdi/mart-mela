import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FRONT_PAGE } from './data/site'

/*
 * Two looks live here: the circus site and the lockdown teaser. Each has its own global CSS,
 * so only one is ever loaded; crossing between them reloads the page.
 */
const look = () => {
  if (location.hash.startsWith('#/teaser')) return 'teaser'
  if (location.hash.startsWith('#/')) return 'circus'
  return FRONT_PAGE
}

const shown = look()
window.addEventListener('hashchange', () => { if (look() !== shown) location.reload() })

const { default: Page } = shown === 'teaser' ? await import('./teaser') : await import('./circus/Circus')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
