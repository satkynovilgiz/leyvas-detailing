import { PACKAGES, type PackageId } from '../config/business'
import { useBooking } from '../state/booking'
import { scrollToTarget } from '../lib/scroll'
import { SplitHeading } from './ui/SplitHeading'
import { TiltCard } from './ui/TiltCard'
import { Magnetic } from './ui/Magnetic'
import { IconArrow, IconCheck } from './ui/Icons'

export function Packages() {
  const { setPkg } = useBooking()
  const quote = (id: PackageId) => {
    setPkg(id)
    scrollToTarget('#book')
    // move keyboard focus to the preselected field once we arrive
    window.setTimeout(() => document.getElementById('f-package')?.focus({ preventScroll: true }), 900)
  }

  return (
    <section id="packages" tabIndex={-1} aria-labelledby="packages-title" className="relative py-24 outline-none sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="label mb-4">Packages</p>
          <SplitHeading id="packages-title" className="display text-[clamp(2rem,4.4vw,3.5rem)]">
            Choose your detail
          </SplitHeading>
          <p className="mt-6 max-w-[34rem] leading-7 text-muted">
            Every car is different, so every package is quoted for your vehicle. Pick one and we'll send you a quote.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 md:grid-cols-3 md:items-stretch">
          {PACKAGES.map((p, i) => (
            <TiltCard key={p.id} as="li" delay={i * 0.08}>
              <article className="panel relative flex h-full flex-col rounded-[16px] p-6 sm:p-8" aria-labelledby={`pkg-${p.id}`}>
                <h3 id={`pkg-${p.id}`} className="display text-2xl">
                  {p.name}
                </h3>
                <p className="mt-2 text-sm text-muted">{p.tagline}</p>
                <div className="my-6 h-px bg-line" />
                <ul className="flex flex-1 flex-col gap-3" aria-label={`${p.name} includes`}>
                  {p.includes.map((item) => (
                    <li key={item} className="flex items-center gap-3 text-[0.9375rem]">
                      <IconCheck className="h-4 w-4 shrink-0 text-faint" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  <Magnetic strength={0.2}>
                    <button
                      type="button"
                      onClick={() => quote(p.id)}
                      className={`btn w-full ${p.featured ? 'btn-primary' : 'btn-ghost'}`}
                      aria-label={`Get a quote for the ${p.name} package`}
                    >
                      Get a quote <IconArrow />
                    </button>
                  </Magnetic>
                </div>
              </article>
            </TiltCard>
          ))}
        </ul>
      </div>
    </section>
  )
}
