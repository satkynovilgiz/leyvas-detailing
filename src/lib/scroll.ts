import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { CHAPTER_ANCHORS } from '../scene/timeline'
import { sceneState } from '../scene/store'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

export function initSmoothScroll(reduced: boolean) {
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((time) => lenis?.raf(time * 1000))
    gsap.ticker.lagSmoothing(0)
    if (!location.hash) lenis.scrollTo(0, { immediate: true, force: true })
    if (import.meta.env.DEV) (window as unknown as { __lenis: Lenis }).__lenis = lenis
  }
  initChapters()
  return () => {
    lenis?.destroy()
    lenis = null
  }
}

/** Smooth-scroll to a selector / element (falls back to native). */
export function scrollToTarget(target: string | HTMLElement, offset = 0) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!el) return
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
  } else {
    const y = el.getBoundingClientRect().top + window.scrollY + offset
    window.scrollTo({ top: y, behavior: sceneState.reducedMotion ? 'auto' : 'smooth' })
  }
}

// ── scroll → chapter time t ───────────────────────────────────────────────
let anchors: number[] = []

function measure() {
  const vh = window.innerHeight
  anchors = CHAPTER_ANCHORS.map((sel, i) => {
    if (i === 0) return 0
    const el = document.querySelector<HTMLElement>(sel)
    if (!el) return Number.NaN
    const r = el.getBoundingClientRect()
    const top = r.top + window.scrollY
    // service chapters land when their centre is centred (middle of the sticky card);
    // page sections (#packages, #book) land as soon as their top reaches the top area
    const h = el.dataset.chapter ? r.height : Math.min(r.height, vh * 0.8)
    return Math.max(0, top + h / 2 - vh / 2)
  })
}

if (import.meta.env.DEV) (window as unknown as { __anchors: () => number[] }).__anchors = () => anchors

function update() {
  const y = window.scrollY
  let t = 0
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i]
    const b = anchors[i + 1]
    if (Number.isNaN(a) || Number.isNaN(b)) continue
    if (y >= b) {
      t = i + 1
      continue
    }
    if (y >= a) t = i + (y - a) / Math.max(1, b - a)
    break
  }
  sceneState.tTarget = t
}

function initChapters() {
  ScrollTrigger.addEventListener('refresh', () => {
    measure()
    update()
  })
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update })
  measure()
  update()
}
