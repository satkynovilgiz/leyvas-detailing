import { useEffect } from 'react'
import { SceneHost } from './components/SceneHost'
import { Loader } from './components/Loader'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Services } from './components/Services'
import { Packages } from './components/Packages'
import { Vehicles } from './components/Vehicles'
import { HowItWorks } from './components/HowItWorks'
import { InfoStrip } from './components/InfoStrip'
import { Booking } from './components/Booking'
import { Gallery } from './components/Gallery'
import { Footer } from './components/Footer'
import { Cursor } from './components/Cursor'
import { BookingProvider } from './state/booking'
import { initSmoothScroll } from './lib/scroll'
import { initSound } from './audio/SoundManager'
import { sceneState } from './scene/store'

export default function App() {
  useEffect(() => initSmoothScroll(sceneState.reducedMotion), [])
  useEffect(() => initSound(), [])
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      sceneState.mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      sceneState.mouse.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <BookingProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:rounded-[10px] focus:bg-accent focus:px-5 focus:py-3 focus:font-medium focus:text-accent-ink"
      >
        Skip to content
      </a>
      <Loader active={!sceneState.mobile} />
      <SceneHost enabled />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero />
        <Services />
        <Packages />
        <Vehicles />
        <HowItWorks />
        <InfoStrip />
        <Booking />
        <Gallery />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
      <Cursor />
    </BookingProvider>
  )
}
