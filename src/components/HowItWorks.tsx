import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { STEPS } from '../config/business'
import { prefersReducedMotion } from '../lib/device'
import { SplitHeading } from './ui/SplitHeading'
import { TiltCard } from './ui/TiltCard'

gsap.registerPlugin(ScrollTrigger)

export function HowItWorks() {
  const list = useRef<HTMLOListElement>(null)
  const line = useRef<HTMLDivElement>(null)

  // step numbers count in (00 → 0n) and a progress line draws across
  useEffect(() => {
    const el = list.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-count]').forEach((n, i) => {
        const target = Number(n.dataset.count)
        const obj = { v: 0 }
        gsap.to(obj, {
          v: target,
          duration: 1.2,
          delay: i * 0.12,
          ease: 'power3.out',
          snap: { v: 1 },
          onUpdate: () => (n.textContent = String(Math.round(obj.v)).padStart(2, '0')),
          scrollTrigger: { trigger: el, start: 'top 80%', toggleActions: 'play none none reset' },
        })
      })
      // the line sits outside the <ol>, so target it by ref (a scoped selector missed it)
      if (line.current) gsap.from(line.current, {
        scaleX: 0,
        transformOrigin: 'left',
        duration: 1.6,
        ease: 'expo.inOut',
        scrollTrigger: { trigger: el, start: 'top 80%', toggleActions: 'play none none reverse' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section id="how" tabIndex={-1} aria-labelledby="how-title" className="relative py-24 outline-none sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="label mb-4">How it works</p>
        <SplitHeading id="how-title" className="display max-w-3xl text-[clamp(2rem,4.4vw,3.5rem)]">
          Four steps to a fresh car
        </SplitHeading>

        <div className="relative mt-12">
          <div ref={line} className="how-line absolute top-0 right-0 left-0 hidden h-px bg-accent md:block" aria-hidden="true" />
          <ol ref={list} className="grid gap-4 md:grid-cols-4 md:pt-8">
            {STEPS.map((s, i) => (
              <TiltCard key={s.n} as="li" delay={i * 0.1}>
                <div className="panel h-full rounded-[16px] p-6">
                  <span className="chapter block" data-count={s.n} aria-hidden="true">
                    {String(s.n).padStart(2, '0')}
                  </span>
                  <h3 className="mt-8 text-lg font-medium">
                    <span className="sr-only">Step {s.n}: </span>
                    {s.title}
                  </h3>
                  <p className="mt-2 text-[0.9375rem] leading-6 text-muted">{s.body}</p>
                </div>
              </TiltCard>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
