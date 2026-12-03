import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { hasFinePointer, prefersReducedMotion } from '../../lib/device'

/** Pulls its child toward the cursor while hovered (mouse only; off on touch devices). */
export function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !hasFinePointer() || prefersReducedMotion()) return
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' })
    // rect read once on enter (the element moves itself, so re-reading it on every
    // move also fed its own offset back in); moves applied once per frame
    let cx = 0
    let cy = 0
    let raf = 0
    let center: { x: number; y: number } | null = null
    const enter = () => {
      const r = el.getBoundingClientRect()
      const tx = Number(gsap.getProperty(el, 'x')) || 0
      const ty = Number(gsap.getProperty(el, 'y')) || 0
      center = { x: r.left - tx + r.width / 2, y: r.top - ty + r.height / 2 }
    }
    const apply = () => {
      raf = 0
      if (!center) enter()
      xTo((cx - center!.x) * strength)
      yTo((cy - center!.y) * strength)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      cx = e.clientX
      cy = e.clientY
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const leave = () => {
      center = null
      cancelAnimationFrame(raf)
      raf = 0
      xTo(0)
      yTo(0)
    }
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])
  return (
    <span ref={ref} className="inline-block will-change-transform">
      {children}
    </span>
  )
}
