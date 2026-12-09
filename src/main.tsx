import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/anton/latin-400.css'
import './index.css'
import App from './App'
import { page } from './state/page'
import { isMobileDevice, prefersReducedMotion } from './lib/device'

// always start at the top so the hero intro plays from the beginning
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
if (!location.hash) window.scrollTo(0, 0)

page.reducedMotion = prefersReducedMotion()
page.mobile = isMobileDevice()

// hidden sound debug page (not linked anywhere, noindex)
const SoundTest = lazy(() => import('./audio/SoundTest'))
const isSoundTest = location.pathname.replace(/\/$/, '') === '/sound-test'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSoundTest ? (
      <Suspense fallback={null}>
        <SoundTest />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
