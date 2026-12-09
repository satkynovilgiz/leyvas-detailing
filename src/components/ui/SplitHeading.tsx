import { useEffect, useRef, type ElementType, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { prefersReducedMotion } from '../../lib/device'

gsap.registerPlugin(ScrollTrigger, SplitText)

/**
 * Heading whose words rise out of a line mask on scroll.
 * `wordClass` goes on every word (e.g. "grad-text": a gradient on the parent
 * would be lost once the words are moved into their own layers).
 */
export function SplitHeading({
  as: Tag = 'h2',
  children,
  className = '',
  wordClass = '',
  stagger = 0.06,
  id,
}: {
  as?: ElementType
  children: ReactNode
  className?: string
  wordClass?: string
  stagger?: number
  id?: string
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    let split: SplitText | null = null
    const ctx = gsap.context(() => {
      split = SplitText.create(el, { type: 'words,lines', mask: 'lines', linesClass: 'split-line', wordsClass: wordClass, aria: 'auto' })
      gsap.from(split.words, {
        yPercent: 110,
        duration: 1,
        stagger,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
      })
    })
    return () => {
      ctx.revert()
      split?.revert()
    }
  }, [stagger, wordClass])

  return (
    <Tag ref={ref} className={prefersReducedMotion() ? `${className} ${wordClass}` : className} id={id}>
      {children}
    </Tag>
  )
}
