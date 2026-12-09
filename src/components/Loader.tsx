import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { IMAGES } from '../config/images.gen'
import { LOADING_TIPS } from '../config/vice'
import { page, setRevealed } from '../state/page'

/** Never hold the page longer than this. */
const MAX_WAIT = 3500
/** Long enough to read one tip. */
const MIN_SHOW = 1400
const SEEN_KEY = 'leyvas-loaded'

/** The hero art the browser will pick (same rules as the hero <picture>). */
function heroUrl() {
  const wide = IMAGES.heroWide as { src: string } | null
  return wide && matchMedia('(orientation: landscape)').matches ? wide.src : IMAGES.hero.src
}

/**
 * Game-style loading screen: the poster art, a spinning badge, rotating tips.
 * Waits for the fonts and the hero art (capped at MAX_WAIT), then fades out and
 * starts the hero. Shown once per session; later visits skip straight in.
 */
export function Loader() {
  const [skip] = useState(() => {
    try {
      return sessionStorage.getItem(SEEN_KEY) === '1'
    } catch {
      return false
    }
  })
  const [gone, setGone] = useState(skip)
  const [tip, setTip] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length))
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (skip) {
      setRevealed()
      return
    }
    const html = document.documentElement
    html.style.overflow = 'hidden'
    const t0 = performance.now()
    let done = false
    const finish = () => {
      if (done) return
      done = true
      try {
        sessionStorage.setItem(SEEN_KEY, '1')
      } catch {
        /* private mode */
      }
      const wait = Math.max(0, MIN_SHOW - (performance.now() - t0))
      window.setTimeout(() => {
        html.style.overflow = ''
        window.scrollTo(0, 0)
        gsap.to(root.current, {
          opacity: 0,
          duration: page.reducedMotion ? 0.3 : 0.8,
          ease: 'power2.inOut',
          onStart: () => setRevealed(),
          onComplete: () => setGone(true),
        })
      }, wait)
    }
    const img = new Image()
    img.src = heroUrl()
    Promise.all([document.fonts.ready, img.decode().catch(() => {})]).then(finish)
    const cap = window.setTimeout(finish, MAX_WAIT)
    const rot = window.setInterval(() => setTip((i) => (i + 1) % LOADING_TIPS.length), 2200)
    return () => {
      clearTimeout(cap)
      clearInterval(rot)
      html.style.overflow = ''
    }
  }, [skip])

  if (gone) return null
  return (
    <div ref={root} className="fixed inset-0 z-[90] overflow-hidden bg-night" role="status" aria-label="Loading">
      {/* the whole poster (never cropped) over its pre-blurred, darkened copy */}
      <img src={IMAGES.hero.blur} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover" />
      <img
        src={IMAGES.hero.small}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-contain opacity-70 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_45%,#000_60%,transparent_100%)]"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(18_10_26/0.2)_0%,rgb(18_10_26/0.5)_55%,rgb(18_10_26/0.95)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 px-5 pb-[max(2rem,6svh)] sm:px-10">
        <p key={tip} className="kicker max-w-[22rem] text-fg [animation:tip-in_400ms_var(--ease-out)]">
          {LOADING_TIPS[tip]}
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <span className="kicker hidden text-muted sm:inline">Loading</span>
          {/* spinning badge */}
          <span className="relative grid h-12 w-12 place-items-center" aria-hidden="true">
            <span className="spin absolute inset-0 rounded-full border-2 border-white/10 border-t-pink border-r-orange" />
            {IMAGES.logo ? (
              <img src={(IMAGES.logo as { src: string }).src} alt="" className="h-6 w-6 object-contain" />
            ) : (
              <span className="font-display text-xl text-gold">L</span>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
