import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SERVICES } from '../config/business'
import { prefersReducedMotion } from '../lib/device'
import { SplitHeading } from './ui/SplitHeading'
import { TiltCard } from './ui/TiltCard'

gsap.registerPlugin(ScrollTrigger)

/**
 * Four tall "chapter" blocks. Each has a sticky card that slides in while the
 * 3D camera performs that chapter (anchors: [data-chapter="1..4"]).
 */
export function Services() {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-chapter]').forEach((ch) => {
        const card = ch.querySelector<HTMLElement>('.svc-card')
        if (!card) return
        const fromX = card.dataset.side === 'left' ? -90 : 90
        gsap
          .timeline({
            scrollTrigger: { trigger: ch, start: 'top 65%', end: 'bottom 35%', toggleActions: 'play reverse play reverse' },
          })
          .fromTo(
            card,
            { opacity: 0, x: fromX, rotateY: fromX > 0 ? -16 : 16, transformPerspective: 1100 },
            { opacity: 1, x: 0, rotateY: 0, duration: 1.2, ease: 'expo.out' },
          )
          .from(card.querySelectorAll('.svc-stagger'), { opacity: 0, y: 18, stagger: 0.07, duration: 0.9, ease: 'expo.out' }, 0.15)
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="services" ref={root} tabIndex={-1} aria-labelledby="services-title" className="relative outline-none">
      <div className="mx-auto max-w-7xl px-5 pt-24 sm:px-8">
        <p className="label mb-4">Services</p>
        <SplitHeading className="display max-w-3xl text-[clamp(2rem,4.4vw,3.5rem)]" id="services-title">
          Every detail, done where you are
        </SplitHeading>
      </div>

      {SERVICES.map((s) => (
        <div key={s.id} data-chapter={s.chapter} className="relative h-[170vh]">
          <div className="sticky top-0 flex h-[100svh] items-end pb-8 sm:items-center sm:pb-0">
            <div className={`mx-auto flex w-full max-w-7xl px-4 sm:px-8 ${s.side === 'right' ? 'sm:justify-end' : ''}`}>
              <TiltCard reveal={false} className="w-full sm:w-[25rem]" as="article">
                <div className="svc-card panel rounded-[16px] p-6 sm:p-8" data-side={s.side}>
                  <p className="svc-stagger flex items-baseline gap-3">
                    <span className="chapter">{String(s.chapter).padStart(2, '0')}</span>
                    <span className="label">{s.eyebrow}</span>
                  </p>
                  <h3 className="svc-stagger display mt-4 text-[1.75rem] sm:text-[2rem]">{s.title}</h3>
                  <p className="svc-stagger mt-4 text-[0.9375rem] leading-6 text-muted">{s.body}</p>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {s.points.map((p) => (
                      <li key={p} className="svc-stagger rounded-[6px] border border-line bg-white/[0.03] px-2 py-1 text-[0.8125rem] text-muted">
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </TiltCard>
            </div>
          </div>
        </div>
      ))}
    </section>
  )
}
