import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { hasFinePointer, prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger)

/**
 * Glass card that fades/rises/tilts in on scroll and tilts toward the cursor.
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
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width - 0.5
        const py = (e.clientY - r.top) / r.height - 0.5
        ry(px * 9)
        rx(-py * 9)
        inner.style.setProperty('--mx', `${(px + 0.5) * 100}%`)
        inner.style.setProperty('--my', `${(py + 0.5) * 100}%`)
      }
      const leave = () => {
        rx(0)
        ry(0)
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      cleanup = () => {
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
