import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/unbounded/latin-500.css'
import './index.css'
import App from './App'
import { sceneState } from './scene/store'
import { isLiteMode, isLowEndDevice, isLowMemoryDevice, isMobileDevice, prefersReducedMotion, supportsWebGL } from './lib/device'

// always start at the top so the arrival intro plays from the beginning
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
if (!location.hash) window.scrollTo(0, 0)

sceneState.reducedMotion = prefersReducedMotion()
sceneState.mobile = isMobileDevice()
// quality tier is decided once here and never changes at runtime
// (?q=high / ?q=low force a tier for testing)
const forcedQ = new URLSearchParams(location.search).get('q')
sceneState.quality =
  forcedQ === 'high' || forcedQ === 'low' ? forcedQ : sceneState.mobile || isLowEndDevice() ? 'low' : 'high'
sceneState.posterOnly = isLiteMode()
// phones never run the live scene: they scrub a pre-rendered video instead, and so
// do desktops with little memory (?mode=webgl / ?mode=video force one for testing)
const forcedMode = new URLSearchParams(location.search).get('mode')
sceneState.mode =
  forcedMode === 'webgl' || forcedMode === 'video'
    ? forcedMode
    : sceneState.mobile || isLowMemoryDevice() || !supportsWebGL()
      ? 'video'
      : 'webgl'

// hidden sound debug page (not linked anywhere, noindex)
const SoundTest = lazy(() => import('./audio/SoundTest'))
const isSoundTest = location.pathname.replace(/\/$/, '') === '/sound-test'
// dev-only scroll video renderer (?render=portrait | landscape)
const VideoRender = import.meta.env.DEV ? lazy(() => import('./dev/VideoRender')) : null
const isVideoRender = !!VideoRender && new URLSearchParams(location.search).has('render')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isVideoRender && VideoRender ? (
      <Suspense fallback={null}>
        <VideoRender />
      </Suspense>
    ) : isSoundTest ? (
      <Suspense fallback={null}>
        <SoundTest />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
