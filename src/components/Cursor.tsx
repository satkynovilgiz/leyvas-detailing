import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { hasFinePointer, prefersReducedMotion } from '../lib/device'

/** Dot + ring cursor that grows over interactive elements (desktop only). */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hasFinePointer() || prefersReducedMotion() || !dot.current || !ring.current) return
    document.documentElement.classList.add('has-cursor')
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.12, ease: 'power3.out' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.12, ease: 'power3.out' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.5, ease: 'power3.out' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.5, ease: 'power3.out' })
    let shown = false
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      if (!shown) {
        shown = true
        gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.3 })
      }
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
    }
    const over = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      const interactive = t.closest('a, button, [role="slider"], select, label, summary')
      const text = t.closest('input, textarea')
      gsap.to(ring.current, { scale: interactive ? 2.1 : text ? 0.6 : 1, borderColor: interactive ? 'rgba(59,167,255,0.9)' : 'rgba(255,255,255,0.45)', duration: 0.45, ease: 'expo.out' })
      gsap.to(dot.current, { scale: interactive ? 0 : 1, duration: 0.3 })
    }
    const leave = () => {
      shown = false
      gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.3 })
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerover', over)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <>
      <div
        ref={ring}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[80] -mt-5 -ml-5 h-10 w-10 rounded-full border border-white/45 opacity-0"
      />
      <div ref={dot} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[80] -mt-1 -ml-1 h-2 w-2 rounded-full bg-accent opacity-0" />
    </>
  )
}
