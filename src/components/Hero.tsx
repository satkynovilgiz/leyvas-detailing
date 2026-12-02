import { useEffect, useRef, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { BUSINESS } from '../config/business'
import { sceneState, subscribe } from '../scene/store'
import { scrollToTarget } from '../lib/scroll'
import { prefersReducedMotion } from '../lib/device'
import { Magnetic } from './ui/Magnetic'
import { SplitHeading } from './ui/SplitHeading'
import { IconArrow } from './ui/Icons'

export function Hero() {
  const revealed = useSyncExternalStore(subscribe, () => sceneState.revealed)
  const rest = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!revealed || prefersReducedMotion() || !rest.current) return
    gsap.from(rest.current.children, { opacity: 0, y: 24, duration: 1.2, stagger: 0.1, delay: 0.9, ease: 'expo.out' })
  }, [revealed])

  return (
    <section id="hero" tabIndex={-1} aria-labelledby="hero-title" className="relative flex min-h-[100svh] items-end pb-16 outline-none sm:items-center sm:pb-0">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="max-w-[42rem] pt-24 sm:-mt-8">
          <p className="label mb-6">Mobile auto detailing in {BUSINESS.serviceArea.split(',')[0]} &amp; the Bay Area</p>
          <SplitHeading
            as="h1"
            id="hero-title"
            play={revealed}
            stagger={0.09}
            className="display text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.04] tracking-[-0.03em]"
          >
            A full detail, wherever your car is parked
          </SplitHeading>
          <div ref={rest}>
            <p className="mt-6 max-w-[30rem] text-base leading-7 text-muted sm:text-lg sm:leading-[1.75rem]">
              Interior cleaning, exterior hand wash, wax &amp; polish and wheel detailing. We come to you, {BUSINESS.hours}.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnetic>
                <a
                  href="#book"
                  onClick={(e) => {
                    e.preventDefault()
                    scrollToTarget('#book')
                  }}
                  className="btn btn-primary"
                >
                  Book a detail <IconArrow />
                </a>
              </Magnetic>
              <Magnetic>
                <a
                  href="#packages"
                  onClick={(e) => {
                    e.preventDefault()
                    scrollToTarget('#packages')
                  }}
                  className="btn btn-ghost"
                >
                  See packages
                </a>
              </Magnetic>
            </div>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-faint sm:flex" aria-hidden="true">
        Scroll
        <span className="h-8 w-px bg-white/[0.16]" />
      </div>
    </section>
  )
}
