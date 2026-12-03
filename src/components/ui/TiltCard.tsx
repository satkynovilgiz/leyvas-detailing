import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { hasFinePointer, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger)

// one shared passive listener: cached rects go stale when the page scrolls
let scrollEpoch = 0
if (typeof window !== 'undefined') window.addEventListener('scroll', () => scrollEpoch++, { passive: true })

/**
 * Glass card that fades/rises/tilts in on scroll and tilts toward the cursor
 * (mouse only; never on touch devices).
 * `reveal={false}` when a parent drives the entrance itself.
 */
export function TiltCard({
  children,
  className = '',
  reveal = true,
  delay = 0,
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  reveal?: boolean
  delay?: number
  as?: 'div' | 'article' | 'li'
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      if (reveal) {
        gsap.from(el, {
          opacity: 0,
          y: 70,
          rotateX: 14,
          transformPerspective: 1000,
          duration: 1.2,
          delay,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
        })
      }
    })
    let cleanup = () => {}
    if (hasFinePointer()) {
      const inner = el.firstElementChild as HTMLElement
      const rx = gsap.quickTo(inner, 'rotateX', { duration: 0.8, ease: 'power3.out' })
      const ry = gsap.quickTo(inner, 'rotateY', { duration: 0.8, ease: 'power3.out' })
      gsap.set(inner, { transformPerspective: 900 })
      // the rect is read once on enter (not on every move), and moves are applied
      // at most once per frame
      let rect: DOMRect | null = null
      let rectEpoch = -1
      let raf = 0
      let cx = 0
      let cy = 0
      const apply = () => {
        raf = 0
        if (!rect || rectEpoch !== scrollEpoch) {
          rect = el.getBoundingClientRect()
          rectEpoch = scrollEpoch
        }
        const px = (cx - rect.left) / rect.width - 0.5
        const py = (cy - rect.top) / rect.height - 0.5
        ry(px * 9)
        rx(-py * 9)
        inner.style.setProperty('--mx', `${(px + 0.5) * 100}%`)
        inner.style.setProperty('--my', `${(py + 0.5) * 100}%`)
      }
      const enter = () => {
        rect = el.getBoundingClientRect()
        rectEpoch = scrollEpoch
      }
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        cx = e.clientX
        cy = e.clientY
        if (!raf) raf = requestAnimationFrame(apply)
      }
      const leave = () => {
        rect = null
        cancelAnimationFrame(raf)
        raf = 0
        rx(0)
        ry(0)
      }
      el.addEventListener('pointerenter', enter)
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      cleanup = () => {
        cancelAnimationFrame(raf)
        el.removeEventListener('pointerenter', enter)
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', leave)
      }
    }
    return () => {
      ctx.revert()
      cleanup()
    }
  }, [reveal, delay])
  return (
    <Tag ref={ref as never} className={className}>
      <div className="tilt-inner relative h-full will-change-transform [transform-style:preserve-3d]">{children}</div>
    </Tag>
  )
}
