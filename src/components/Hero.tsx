import { useEffect, useRef, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { BUSINESS } from '../config/business'
import { HERO } from '../config/vice'
import { IMAGES } from '../config/images.gen'
import { page, subscribe } from '../state/page'
import { scrollToTarget } from '../lib/scroll'
import { Magnetic } from './ui/Magnetic'
import { IconArrowUpRight } from './ui/Icons'

gsap.registerPlugin(ScrollTrigger)

/** viewBox of the mask artwork; `meet` keeps the letters on screen at any aspect. */
const VB = { w: 1600, h: 900 }
/** the cover rect reaches far outside the viewBox so it still fills the screen */
const BIG = 8000

/**
 * The hero: a black screen with the logo cut out of it, the hero image seen
 * through the letters. Scrolling flies the camera through the letters (the cut-out
 * layer scales up ~30x and fades), the image settles from 1.2 → 1, then the
 * tagline and headline come in.
 *
 * Sticky stage (no GSAP pin: cheaper on iOS). Transform + opacity only.
 * The next section is pulled up over the last 100svh (see PosterPanel).
 */
export function Hero() {
  const revealed = useSyncExternalStore(subscribe, () => page.revealed)
  const root = useRef<HTMLElement>(null)
  const imgLayer = useRef<HTMLDivElement>(null)
  const mask = useRef<HTMLDivElement>(null)
  const maskIntro = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const hint = useRef<HTMLDivElement>(null)
  const grade = useRef<HTMLDivElement>(null)
  const reduced = page.reducedMotion
  const mobile = page.mobile
  // scroll length of the fly-through (svh)
  const flight = reduced ? 0 : mobile ? HERO.flightMobile : HERO.flight
  // then the finished hero holds, fully visible and tappable, before the Wash
  // panel (pulled up 100svh) starts to wipe over it
  const hold = reduced ? 0 : mobile ? HERO.holdMobile : HERO.hold

  // scroll-driven fly-through
  useEffect(() => {
    const el = root.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      const lines = copy.current!.children
      // hidden until the end of the fly-through (set explicitly: a staggered
      // fromTo only pre-renders its first target)
      gsap.set(lines, { opacity: 0, y: 40 })
      gsap.set(grade.current, { opacity: 0 })
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            // done `hold` svh before the next panel starts to slide over the stage
            end: () => `+=${(flight / 100) * window.innerHeight}`,
            scrub: mobile ? true : 0.6,
            invalidateOnRefresh: true,
          },
        })
        .to(hint.current, { opacity: 0, duration: 0.08 }, 0)
        .to(mask.current, { scale: mobile ? HERO.zoomMobile : HERO.zoom, duration: 0.8, ease: 'power3.in' }, 0)
        .to(mask.current, { opacity: 0, duration: 0.22 }, 0.5)
        .fromTo(imgLayer.current, { scale: 1.2 }, { scale: 1, duration: 0.8 }, 0)
        .to(grade.current, { opacity: 1, duration: 0.2 }, 0.6)
        .to(lines, { opacity: 1, y: 0, duration: 0.14, stagger: 0.04 }, 0.7)
        .to({}, { duration: 0.12 })
    }, el)
    return () => ctx.revert()
  }, [reduced, mobile, flight])

  // arrival once the loading screen leaves
  useEffect(() => {
    if (!revealed || !maskIntro.current) return
    if (reduced) {
      gsap.from(root.current!.querySelectorAll('[data-fade]'), { opacity: 0, duration: 0.8, stagger: 0.1 })
      return
    }
    gsap.fromTo(maskIntro.current, { scale: 0.86, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.6, ease: 'expo.out' })
    gsap.fromTo(hint.current, { opacity: 0 }, { opacity: 1, duration: 1, delay: 1.2 })
  }, [revealed, reduced])

  const logo = IMAGES.logo as { src: string; width: number; height: number } | null
  const logoW = 1300
  const logoH = logo ? (logo.height / logo.width) * logoW : 0

  return (
    <section
      id="hero"
      ref={root}
      tabIndex={-1}
      aria-labelledby="hero-title"
      className="relative outline-none"
      style={{ height: reduced ? '100svh' : `${flight + hold + 200}svh` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-night">
        {/* the image behind the letters */}
        <div ref={imgLayer} className="absolute inset-0 will-change-transform" data-fade>
          <HeroPicture />
          {/* grade for the copy: bottom band on portrait (stays below the headlight),
              left side on landscape */}
          <div ref={grade} className="absolute inset-0">
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_68%,rgb(18_10_26/0.92)_92%)] landscape:hidden" />
            <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgb(18_10_26/0.9)_0%,rgb(18_10_26/0.55)_38%,transparent_60%)] landscape:block" />
          </div>
        </div>

        {/* the night with the logo cut out of it */}
        {!reduced && (
          <div ref={mask} className="absolute inset-0 origin-[50%_50%] will-change-transform" aria-hidden="true">
            <div ref={maskIntro} className="absolute inset-0 opacity-0 will-change-transform">
              <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid meet">
                <defs>
                  <radialGradient id="hero-glow" gradientUnits="userSpaceOnUse" cx={VB.w / 2} cy={VB.h / 2} r={VB.w * 0.75}>
                    <stop offset="0" stopColor="#4a1238" />
                    <stop offset="0.35" stopColor="#241030" />
                    <stop offset="1" stopColor="#120a1a" />
                  </radialGradient>
                  <linearGradient id="hero-stroke" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#ff2a6d" />
                    <stop offset="1" stopColor="#fa741f" />
                  </linearGradient>
                  {logo && (
                    <filter id="hero-to-black">
                      <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
                    </filter>
                  )}
                  <filter id="hero-blur" x="-20%" y="-50%" width="140%" height="200%">
                    <feGaussianBlur stdDeviation="16" />
                  </filter>
                  <mask id="hero-knock" maskUnits="userSpaceOnUse" x={-BIG} y={-BIG} width={BIG * 2 + VB.w} height={BIG * 2 + VB.h}>
                    <rect x={-BIG} y={-BIG} width={BIG * 2 + VB.w} height={BIG * 2 + VB.h} fill="#fff" />
                    {logo ? (
                      <image
                        href={logo.src}
                        x={(VB.w - logoW) / 2}
                        y={(VB.h - logoH) / 2}
                        width={logoW}
                        height={logoH}
                        filter="url(#hero-to-black)"
                      />
                    ) : (
                      <text {...wordProps} fill="#000">
                        {HERO.maskWord}
                      </text>
                    )}
                  </mask>
                </defs>
                <rect x={-BIG} y={-BIG} width={BIG * 2 + VB.w} height={BIG * 2 + VB.h} fill="url(#hero-glow)" mask="url(#hero-knock)" />
                {!logo && (
                  <>
                    {/* neon edge: a blurred glow + a crisp outline */}
                    <text {...wordProps} fill="none" stroke="url(#hero-stroke)" strokeWidth={10} opacity={0.55} filter="url(#hero-blur)">
                      {HERO.maskWord}
                    </text>
                    <text {...wordProps} fill="none" stroke="url(#hero-stroke)" strokeWidth={2.5}>
                      {HERO.maskWord}
                    </text>
                  </>
                )}
              </svg>
            </div>
          </div>
        )}

        {/* tagline + headline (revealed at the end of the fly-through) */}
        <div
          ref={copy}
          className={`absolute inset-x-0 bottom-0 flex flex-col items-center px-5 pb-[max(2rem,5svh)] text-center landscape:inset-y-0 landscape:right-auto ${
            // no wide art: the vertical art is contained on the right; its left edge sits
            // at 0.88 × (100vw − 0.8 × 100svh), so the copy stops 2.5rem before it
            IMAGES.heroWide ? 'landscape:w-[min(46rem,52%)]' : 'landscape:w-[min(46rem,max(36%,calc(88vw_-_70.4svh_-_2.5rem)))]'
          } landscape:items-start landscape:justify-center landscape:pb-0 landscape:pl-[max(1.25rem,6vw)] landscape:text-left`}
        >
          <p className="kicker text-fg" data-fade>
            {HERO.tagline}
          </p>
          <h1 id="hero-title" className="display mt-2 text-[clamp(2.75rem,13vw,4.5rem)] whitespace-nowrap landscape:mt-4 landscape:text-[clamp(4rem,9vw,10rem)] landscape:whitespace-normal" data-fade>
            <span className="sr-only">{BUSINESS.name}: mobile auto detailing in the Bay Area. </span>
            <span className="grad-text">{HERO.headline}</span>
          </h1>
          <p className="mt-5 hidden max-w-md text-base leading-7 text-fg/85 landscape:block" data-fade>
            {HERO.body}
          </p>
          <div className="mt-4 flex flex-nowrap justify-center gap-2 [&_.btn]:min-h-11 [&_.btn]:px-4 [&_.btn]:text-xs landscape:mt-8 landscape:flex-wrap landscape:justify-start landscape:gap-3 landscape:[&_.btn]:min-h-12 landscape:[&_.btn]:px-6 landscape:[&_.btn]:text-sm" data-fade>
            <Magnetic>
              <a
                href="#book"
                data-sfx="rev"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToTarget('#book')
                }}
                className="btn btn-gold"
              >
                Book a detail <IconArrowUpRight />
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href="#packages"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToTarget('#packages')
                }}
                className="btn btn-ghost"
              >
                See packages
              </a>
            </Magnetic>
          </div>
        </div>

        {!reduced && (
          <div
            ref={hint}
            className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 opacity-0"
            aria-hidden="true"
          >
            <span className="kicker">Scroll</span>
            <span className="h-10 w-px bg-gradient-to-b from-pink to-transparent" />
          </div>
        )}
      </div>
    </section>
  )
}

/** Vertical art on portrait screens, the wide art (when there is one) on landscape. */
function HeroPicture() {
  const wide = IMAGES.heroWide as { avif: string; webp: string } | null
  const pos = HERO.imagePosition
  return (
    <>
      {/* landscape without wide art: the full vertical art sits on the right
          (face + headlight both visible) over a blurred copy of itself */}
      {!wide && (
        <img
          src={IMAGES.hero.small}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 hidden h-full w-full scale-110 object-cover opacity-70 blur-3xl saturate-150 landscape:block"
          decoding="async"
        />
      )}
      <picture>
      {wide && <source media="(orientation: landscape)" type="image/avif" srcSet={wide.avif} sizes="100vw" />}
      {wide && <source media="(orientation: landscape)" type="image/webp" srcSet={wide.webp} sizes="100vw" />}
      <source type="image/avif" srcSet={IMAGES.hero.avif} sizes="100vw" />
      <source type="image/webp" srcSet={IMAGES.hero.webp} sizes="100vw" />
      <img
        src={IMAGES.hero.src}
        alt={HERO.imageAlt}
        width={IMAGES.hero.width}
        height={IMAGES.hero.height}
        fetchPriority="high"
        decoding="async"
        draggable={false}
        className={`focal relative h-full w-full object-cover ${wide ? '' : 'landscape:object-contain'}`}
        style={
          {
            '--pos-portrait': pos.portrait,
            '--pos-landscape': wide ? pos.wide : pos.landscapeFallback,
          } as React.CSSProperties
        }
      />
      </picture>
      {/* fallback layout: shade the contained art's left edge into the blurred fill */}
      {!wide && (
        <div
          className="pointer-events-none absolute inset-y-0 right-[calc((100vw_-_80svh)_*_0.12)] hidden w-[80svh] bg-[linear-gradient(90deg,rgb(18_10_26/0.85)_0%,transparent_22%)] landscape:block"
          aria-hidden="true"
        />
      )}
    </>
  )
}

const wordProps = {
  x: VB.w / 2,
  y: VB.h / 2,
  textAnchor: 'middle' as const,
  dominantBaseline: 'central' as const,
  fontFamily: 'Anton, Impact, sans-serif',
  fontSize: 430,
  letterSpacing: 6,
}
