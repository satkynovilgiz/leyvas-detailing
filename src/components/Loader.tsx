import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { sceneState, setRevealed } from '../scene/store'

/** Never hold the page longer than this. */
const MAX_WAIT = 7000

/**
 * Minimal 0–100 counter + logo. No buttons: sound is off by default and is
 * turned on from the nav toggle (see initSound in src/audio/SoundManager.ts).
 */
export function Loader({ active }: { active: boolean }) {
  const [gone, setGone] = useState(!active)
  const [loaded, setLoaded] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const finishing = useRef(false)

  const finish = () => {
    if (finishing.current) return
    finishing.current = true
    gsap
      .timeline({ onComplete: () => setGone(true) })
      .to(root.current, { autoAlpha: 0, duration: 0.9, ease: 'power3.inOut' }, 0.1)
      .add(() => setRevealed(), 0.35)
  }

  // progress counter
  useEffect(() => {
    if (!active) {
      setRevealed()
      return
    }
    const shown = { v: 0 }
    const paint = () => {
      const v = Math.round(shown.v)
      if (count.current) count.current.textContent = String(v).padStart(3, '0')
      if (bar.current) bar.current.style.transform = `scaleX(${v / 100})`
    }
    const tick = () => {
      const target = sceneState.ready ? 100 : Math.min(sceneState.progress, 96)
      shown.v += (target - shown.v) * (sceneState.ready ? 0.18 : 0.08)
      if (sceneState.ready && shown.v > 99.5) shown.v = 100
      paint()
      if (shown.v === 100) setLoaded(true)
    }
    gsap.ticker.add(tick)
    const cap = window.setTimeout(() => setLoaded(true), MAX_WAIT)
    return () => {
      gsap.ticker.remove(tick)
      clearTimeout(cap)
    }
  }, [active])

  // leave once loaded
  useEffect(() => {
    if (!active || !loaded) return
    finish()
  }, [active, loaded])

  if (gone) return null
  return (
    <div
      ref={root}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-bg px-6"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Leyva's Detailing"
    >
      <p className="display text-lg">Leyva's Detailing</p>
      <div className="mt-8 h-px w-48 overflow-hidden bg-line" aria-hidden="true">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-accent" />
      </div>
      <span ref={count} className="chapter mt-4" aria-hidden="true">
        000
      </span>
      <span className="sr-only" role="status">
        {loaded ? 'Ready' : 'Loading the 3D studio'}
      </span>

    </div>
  )
}
