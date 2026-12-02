import { BUSINESS } from '../config/business'
import { BEFORE_AFTER, BEFORE_AFTER_PLACEHOLDER, GALLERY } from '../config/gallery'
import { BeforeAfter } from './BeforeAfter'
import { SplitHeading } from './ui/SplitHeading'
import { Reveal } from './ui/Reveal'
import { IconInstagram } from './ui/Icons'

export function Gallery() {
  const pairs = BEFORE_AFTER.length ? BEFORE_AFTER : [BEFORE_AFTER_PLACEHOLDER]
  return (
    <section id="gallery" aria-labelledby="gallery-title" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="label mb-4">Gallery</p>
            <SplitHeading id="gallery-title" className="display text-[clamp(2rem,4.4vw,3.5rem)]">
              The work
            </SplitHeading>
          </div>
          <a href={BUSINESS.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost self-start md:self-auto">
            <IconInstagram /> More on {BUSINESS.instagramHandle}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <Reveal className={`mt-12 grid gap-4 ${pairs.length > 1 ? 'lg:grid-cols-2' : ''}`}>
          {pairs.map((p, i) => (
            <BeforeAfter key={i} {...p} wide={pairs.length === 1} />
          ))}
        </Reveal>

        {GALLERY.length > 0 && (
          <Reveal className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {GALLERY.map((ph, i) => (
              <figure key={ph.src} className={`relative m-0 overflow-hidden rounded-[16px] border border-line ${i === 0 ? 'md:row-span-2' : ''}`}>
                <img src={ph.src} alt={ph.alt} loading="lazy" decoding="async" className="aspect-[4/5] h-full w-full object-cover" />
                {ph.caption && (
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 text-sm">{ph.caption}</figcaption>
                )}
              </figure>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  )
}
