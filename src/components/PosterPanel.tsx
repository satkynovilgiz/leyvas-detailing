import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { IMAGES } from '../config/images.gen'
import { PANEL_HOLD, type PANELS } from '../config/vice'
import { decodeAhead } from '../lib/decodeAhead'
import { page } from '../state/page'
import { IconCheck } from './ui/Icons'
import { Picture } from './ui/Picture'

gsap.registerPlugin(ScrollTrigger)

type Panel = (typeof PANELS)[number]

/**
 * Full-screen painted poster. The section is pulled up 100svh over the previous
 * one, so it wipes in over it while that one is still stuck to the screen;
 * the image counter-moves during the wipe, which reads as a reveal rather than
 * a slide. While stuck: slow Ken Burns zoom and the headline slides in.
 * Transform + opacity only, no GSAP pin (CSS sticky).
 */
export function PosterPanel({ panel, index }: { panel: Panel; index: number }) {
  const root = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const kb = useRef<HTMLDivElement>(null)
  const dim = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const rest = useRef<HTMLDivElement>(null)
  const reduced = page.reducedMotion
  const from = panel.side === 'left' ? -1 : 1
  const bottomCopy = panel.mobileCopy === 'bottom'

  useEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      decodeAhead(el)
      if (reduced) {
        gsap.from([title.current, rest.current], {
          opacity: 0,
          duration: 0.8,
          stagger: 0.1,
          scrollTrigger: { trigger: el, start: 'top 40%', toggleActions: 'play none none reverse' },
        })
        return
      }
      const scrub = page.mobile ? true : 0.5
      // the wipe: image counter-moves while the panel rises over the previous one
      gsap.fromTo(
        inner.current,
        { yPercent: -45 },
        { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub } },
      )
      // Ken Burns while it's on screen
      gsap.fromTo(
        kb.current,
        { scale: 1.12, xPercent: from * -1.5 },
        { scale: 1, xPercent: from * 2, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub } },
      )
      // headline slides in from its side, then the text
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 55%', end: 'top 5%', scrub } })
        .fromTo(title.current, { xPercent: from * 60, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power3.out', duration: 1 })
        .fromTo(rest.current, { y: 40, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.6 }, 0.45)
      // darken while the next section wipes over it
      gsap.fromTo(
        dim.current,
        { opacity: 0 },
        { opacity: 0.7, ease: 'none', scrollTrigger: { trigger: el, start: 'bottom 200%', end: 'bottom bottom', scrub } },
      )
    }, el)
    return () => ctx.revert()
  }, [reduced, from])

  const img = IMAGES[panel.image]
  // cover-fit: on portrait screens the height drives the width (+12% for the Ken Burns zoom)
  const sizes = `(orientation: portrait) ${Math.ceil((112 * img.width) / img.height)}vh, 112vw`
  return (
    <section
      id={panel.id}
      ref={root}
      tabIndex={-1}
      aria-labelledby={`${panel.id}-title`}
      className="relative outline-none"
      style={{
        // 100svh wipe-in + a hold with everything readable + 100svh while the next one wipes over it
        height: reduced ? undefined : `${200 + PANEL_HOLD}svh`,
        marginTop: reduced ? undefined : '-100svh',
        zIndex: 2 + index,
      }}
    >
      <div className={`${reduced ? 'relative min-h-[100svh]' : 'sticky top-0 h-[100svh]'} overflow-hidden bg-night`}>
        <div ref={inner} className="absolute inset-0 will-change-transform">
          <div ref={kb} className="absolute inset-0 will-change-transform">
            <Picture
              img={img}
              alt={panel.imageAlt}
              sizes={sizes}
              className="focal h-full w-full object-cover"
              style={
                panel.imagePosition &&
                ({
                  '--pos-portrait': panel.imagePosition.portrait,
                  '--pos-landscape': panel.imagePosition.landscape,
                } as React.CSSProperties)
              }
            />
          </div>
          {/* light grade so the art stays bright: phones darken the top (copy sits in
              the sky), wider screens darken the copy's side */}
          <div
            className={`absolute inset-0 sm:hidden ${
              bottomCopy
                ? 'bg-[linear-gradient(0deg,rgb(18_10_26/0.92)_0%,rgb(18_10_26/0.72)_40%,rgb(18_10_26/0.3)_60%,transparent_72%)]'
                : 'bg-[linear-gradient(180deg,rgb(18_10_26/0.9)_0%,rgb(18_10_26/0.72)_40%,rgb(18_10_26/0.3)_60%,transparent_72%)]'
            }`}
          />
          <div
            className={`absolute inset-0 hidden sm:block ${
              panel.side === 'left'
                ? 'bg-[linear-gradient(90deg,rgb(18_10_26/0.9)_0%,rgb(18_10_26/0.72)_34%,rgb(18_10_26/0.3)_52%,transparent_66%)]'
                : 'bg-[linear-gradient(270deg,rgb(18_10_26/0.9)_0%,rgb(18_10_26/0.72)_34%,rgb(18_10_26/0.3)_52%,transparent_66%)]'
            }`}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_75%,rgb(18_10_26/0.5))]" />
        </div>

        <div
          className={`relative mx-auto flex h-full min-h-[100svh] max-w-7xl flex-col px-5 sm:justify-center sm:px-8 sm:py-0 ${
            bottomCopy ? 'justify-end pb-14' : 'justify-start pt-24'
          } ${
            panel.side === 'right' ? 'sm:items-end sm:text-right' : ''
          }`}
        >
          <p className="kicker text-orange">{panel.kicker}</p>
          <h2 ref={title} id={`${panel.id}-title`} className="display mt-3 text-[clamp(3.5rem,15vw,11rem)] max-sm:text-[min(15vw,4.5rem)] will-change-transform">
            <span className="grad-text">{panel.title}</span>
          </h2>
          <div ref={rest} className="max-w-md">
            <p className="mt-5 text-base leading-7 text-fg [text-shadow:0_1px_14px_rgb(18_10_26/0.9)] sm:text-lg sm:leading-8">{panel.body}</p>
            <ul className={`mt-6 flex flex-wrap gap-2 ${panel.side === 'right' ? 'sm:justify-end' : ''}`}>
              {panel.points.map((p) => (
                <li
                  key={p}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-night/85 px-3.5 text-fg py-1.5 text-[0.8125rem] font-medium"
                >
                  <IconCheck className="h-3.5 w-3.5 text-pink" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div ref={dim} className="pointer-events-none absolute inset-0 bg-night opacity-0" />
      </div>
    </section>
  )
}
