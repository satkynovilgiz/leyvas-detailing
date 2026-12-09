import { BUSINESS } from '../config/business'
import { BEFORE_AFTER, BEFORE_AFTER_PLACEHOLDER, GALLERY } from '../config/gallery'
import { BeforeAfter } from './BeforeAfter'
import { SplitHeading } from './ui/SplitHeading'
import { Reveal } from './ui/Reveal'
import { IconArrowUpRight, IconInstagram } from './ui/Icons'

/** The work: before/after sliders and photos framed like slightly tilted poster cards. */
export function Gallery() {
  const pairs = BEFORE_AFTER.length ? BEFORE_AFTER : [BEFORE_AFTER_PLACEHOLDER]
  return (
    <section id="gallery" tabIndex={-1} aria-labelledby="gallery-title" className="relative z-10 bg-night pt-12 pb-12 outline-none sm:pt-16 sm:pb-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="kicker">Gallery</p>
            <SplitHeading id="gallery-title" className="display mt-4 text-[clamp(3.25rem,8vw,6.5rem)]" wordClass="grad-text">
              The work
            </SplitHeading>
          </div>
          <a href={BUSINESS.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost self-start md:self-auto">
            <IconInstagram /> More on {BUSINESS.instagramHandle} <IconArrowUpRight />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <Reveal className={`mt-14 grid gap-8 ${pairs.length > 1 ? 'lg:grid-cols-2' : ''}`} y={60}>
          {pairs.map((p, i) => (
            <div key={i}>
              <div className="poster rounded-[20px] border border-white/[0.12] bg-surface p-2.5 shadow-[0_30px_80px_-30px_rgb(255_42_109/0.35)] sm:p-3" style={{ '--tilt': i % 2 ? '1.2deg' : '-1deg' } as React.CSSProperties}>
                <BeforeAfter {...p} wide={pairs.length === 1} />
              </div>
            </div>
          ))}
        </Reveal>

        {GALLERY.length > 0 && (
          <Reveal className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3" y={40}>
            {GALLERY.map((ph, i) => (
              <div key={ph.src}>
                <figure
                  className="poster relative m-0 overflow-hidden rounded-[16px] border border-white/[0.12] bg-surface p-2"
                  style={{ '--tilt': `${[-1.4, 1, -0.6, 1.3, -1, 0.7][i % 6]}deg` } as React.CSSProperties}
                >
                  <img src={ph.src} srcSet={ph.srcSet} sizes="(min-width: 768px) 33vw, 50vw" alt={ph.alt} loading="lazy" decoding="async" className="aspect-[4/5] h-full w-full rounded-[10px] object-cover" />
                  {ph.caption && <figcaption className="px-1 pt-2 pb-1 text-sm text-muted">{ph.caption}</figcaption>}
                </figure>
              </div>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  )
}
