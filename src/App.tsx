import { useEffect } from 'react'
import { Loader } from './components/Loader'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { PosterPanel } from './components/PosterPanel'
import { Packages } from './components/Packages'
import { Gallery } from './components/Gallery'
import { Booking } from './components/Booking'
import { Footer } from './components/Footer'
import { BookingProvider } from './state/booking'
import { PANELS } from './config/vice'
import { initSmoothScroll } from './lib/scroll'
import { initSound } from './audio/SoundManager'
import { page } from './state/page'

export default function App() {
  // Lenis on desktop only; phones keep native (momentum) scrolling
  useEffect(() => initSmoothScroll(!page.mobile && !page.reducedMotion), [])
  useEffect(() => initSound(), [])

  return (
    <BookingProvider>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:font-semibold focus:text-night"
      >
        Skip to content
      </a>
      <Loader />
      <Nav />
      <main id="main" className="relative">
        <Hero />
        {PANELS.map((p, i) => (
          <PosterPanel key={p.id} panel={p} index={i} />
        ))}
        <Packages />
        <Gallery />
        <Booking />
      </main>
      <Footer />
    </BookingProvider>
  )
}
