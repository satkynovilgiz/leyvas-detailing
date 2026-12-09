import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { CHAPTER_ANCHORS, page } from '../state/page'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

/** Lenis smooth scrolling (desktop only: pass false on touch devices). */
export function initSmoothScroll(smooth: boolean) {
  const raf = (time: number) => lenis?.raf(time * 1000)
  if (smooth) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    if (import.meta.env.DEV) (window as unknown as { __lenis: Lenis }).__lenis = lenis
  }
  const offChapters = initChapters()
  return () => {
    gsap.ticker.remove(raf)
    lenis?.destroy()
    lenis = null
    offChapters()
  }
}

/** Smooth-scroll to a selector / element (falls back to native). */
export function scrollToTarget(target: string | HTMLElement, offset = 0) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!el) return
  if (lenis) {
    lenis.scrollTo(el, { offset, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) })
  } else {
    const y = el.getBoundingClientRect().top + window.scrollY + offset
    window.scrollTo({ top: y, behavior: page.reducedMotion ? 'auto' : 'smooth' })
  }
}

// ── scroll → chapter time t (drives the sound cues) ───────────────────────
let anchors: number[] = []

function measure() {
  const vh = window.innerHeight
  anchors = CHAPTER_ANCHORS.map((sel, i) => {
    if (i === 0) return 0
    const el = document.querySelector<HTMLElement>(sel)
    if (!el) return Number.NaN
    const top = el.getBoundingClientRect().top + window.scrollY
    return Math.max(0, top - vh * 0.4)
  })
}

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
  page.t = t
}

function initChapters() {
  const onRefresh = () => {
    measure()
    update()
  }
  ScrollTrigger.addEventListener('refresh', onRefresh)
  const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update })
  onRefresh()
  return () => {
    ScrollTrigger.removeEventListener('refresh', onRefresh)
    st.kill()
  }
}
