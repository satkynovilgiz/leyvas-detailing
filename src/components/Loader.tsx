import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { sceneState, setRevealed } from '../scene/store'
import { sound } from '../audio/SoundManager'

/** If the visitor already chose (remembered), never hold the page longer than this. */
const MAX_WAIT = 7000

/**
 * Minimal 0–100 counter + logo, then two buttons: enter with / without sound.
 * A remembered choice skips the buttons.
 */
export function Loader({ active }: { active: boolean }) {
  const [gone, setGone] = useState(!active)
  const [needsChoice] = useState(() => active && !sound.chosen)
  const [choice, setChoice] = useState<null | boolean>(null)
  const [loaded, setLoaded] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const firstBtn = useRef<HTMLButtonElement>(null)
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
    const cap = window.setTimeout(() => setLoaded(true), needsChoice ? 15000 : MAX_WAIT)
    return () => {
      gsap.ticker.remove(tick)
      clearTimeout(cap)
    }
  }, [active, needsChoice])

  // leave once loaded AND (choice made or not needed)
  useEffect(() => {
    if (!active || !loaded) return
    if (!needsChoice || choice !== null) finish()
  }, [active, loaded, needsChoice, choice])

  useEffect(() => {
    if (needsChoice) firstBtn.current?.focus({ preventScroll: true })
  }, [needsChoice])

  const choose = (on: boolean) => {
    sound.setEnabled(on) // runs inside the click → allowed to unlock audio
    setChoice(on)
  }

  if (gone) return null
  const preferMute = sceneState.reducedMotion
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

      {needsChoice && (
        <div className="mt-12 flex flex-col items-center gap-3 sm:flex-row">
          {(preferMute ? [false, true] : [true, false]).map((on, i) => (
            <button
              key={String(on)}
              ref={i === 0 ? firstBtn : undefined}
              type="button"
              data-sfx-skip
              onClick={() => choose(on)}
              disabled={choice !== null}
              className={`btn min-w-56 ${i === 0 ? 'btn-primary' : 'btn-ghost'} disabled:opacity-60`}
            >
              {on ? 'Enter with sound' : 'Enter without sound'}
            </button>
          ))}
        </div>
      )}
      {needsChoice && (
        <p className="mt-4 text-[0.8125rem] text-faint" aria-live="polite">
          {choice !== null && !loaded ? 'Getting the studio ready…' : 'You can change this anytime with the sound button.'}
        </p>
      )}
    </div>
  )
}
