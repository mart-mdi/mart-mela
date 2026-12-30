import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/big-shoulders-display/700'
import '@fontsource/big-shoulders-display/900'
import '@fontsource/barlow/400'
import '@fontsource/barlow/600'
import '@fontsource/barlow-condensed/600'
import './styles.css'
import './pages.css'
import Site from './Site'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Site />
  </StrictMode>,
)
