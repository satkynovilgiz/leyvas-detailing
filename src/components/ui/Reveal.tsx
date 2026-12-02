import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger)

/** Fades + rises its direct children in, staggered, when scrolled into view. */
export function Reveal({ children, className = '', y = 40, stagger = 0.08 }: { children: ReactNode; className?: string; y?: number; stagger?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from(el.children, {
        opacity: 0,
        y,
        duration: 1.1,
        stagger,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
      })
    })
    return () => ctx.revert()
  }, [y, stagger])
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
