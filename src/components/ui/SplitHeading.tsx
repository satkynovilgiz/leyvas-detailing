import { useEffect, useRef, type ElementType, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger, SplitText)

/**
 * Heading whose words rise out of a line mask on scroll.
 * `trigger="manual"` + `play` lets a parent start it (used by the hero).
 */
export function SplitHeading({
  as: Tag = 'h2',
  children,
  className = '',
  play,
  stagger = 0.06,
  id,
}: {
  as?: ElementType
  children: ReactNode
  className?: string
  /** if provided, the animation waits for this to become true instead of scroll */
  play?: boolean
  stagger?: number
  id?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    let split: SplitText | null = null
    const ctx = gsap.context(() => {
      split = SplitText.create(el, { type: 'words,lines', mask: 'lines', linesClass: 'split-line', aria: 'auto' })
      tl.current = gsap.timeline({
        paused: play !== undefined,
        scrollTrigger:
          play === undefined ? { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' } : undefined,
      })
      tl.current.from(split.words, { yPercent: 110, opacity: 0, rotate: 3, duration: 1.1, stagger, ease: 'expo.out' })
    })
    return () => {
      ctx.revert()
      split?.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stagger])

  useEffect(() => {
    if (play) tl.current?.play()
  }, [play])

  return (
    <Tag ref={ref} className={className} id={id}>
      {children}
    </Tag>
  )
}
