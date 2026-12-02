import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/unbounded/latin-500.css'
import './index.css'
import App from './App'
import { sceneState } from './scene/store'
import { isMobileDevice, prefersReducedMotion } from './lib/device'

// always start at the top so the arrival intro plays from the beginning
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
if (!location.hash) window.scrollTo(0, 0)

sceneState.reducedMotion = prefersReducedMotion()
sceneState.mobile = isMobileDevice()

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
