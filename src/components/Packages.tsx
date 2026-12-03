import { ADD_ONS, PACKAGES, type AddOn, type PackageId } from '../config/business'
import { useBooking } from '../state/booking'
import { scrollToTarget } from '../lib/scroll'
import { SplitHeading } from './ui/SplitHeading'
import { TiltCard } from './ui/TiltCard'
import { Magnetic } from './ui/Magnetic'
import { IconArrow, IconCheck } from './ui/Icons'

export function Packages() {
  const { setPkg, addOns, toggleAddOn } = useBooking()
  const quote = (id: PackageId) => {
    setPkg(id)
    scrollToTarget('#book')
    // move keyboard focus to the preselected field once we arrive
    window.setTimeout(() => document.getElementById('f-package')?.focus({ preventScroll: true }), 900)
  }
  const askAddOn = (a: AddOn) => toggleAddOn(a)

  return (
    <section id="packages" tabIndex={-1} aria-labelledby="packages-title" className="relative py-24 outline-none sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="label mb-4">Packages</p>
          <SplitHeading id="packages-title" className="display text-[clamp(2rem,4.4vw,3.5rem)]">
            Choose your detail
          </SplitHeading>
          <p className="mt-6 max-w-[34rem] leading-7 text-muted">
            Every car is different, so every package is quoted for your vehicle. Contact us for a quote.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 md:grid-cols-3 md:items-stretch">
          {PACKAGES.map((p, i) => (
            <TiltCard key={p.id} as="li" delay={i * 0.08}>
              <article
                className={`panel relative flex h-full flex-col rounded-[16px] p-6 sm:p-8 ${p.featured ? 'border-[color:var(--pkg)]/40' : ''}`}
                style={{ '--pkg': p.accent } as React.CSSProperties}
                aria-labelledby={`pkg-${p.id}`}
              >
                <div className="flex min-h-6 items-center">
                  {p.badge && (
                    <span className="rounded-full border border-[color:var(--pkg)]/40 px-2.5 py-0.5 text-xs font-medium tracking-wide text-[color:var(--pkg)]">
                      {p.badge}
                    </span>
                  )}
                </div>
                <h3 id={`pkg-${p.id}`} className="pkg-title display mt-3 text-2xl">
                  {p.name}
                </h3>
                <p className="mt-2 text-sm text-muted">Contact us for a quote</p>
                <div className="my-6 h-px bg-line" />
                <ul className="flex flex-1 flex-col gap-3" aria-label={`${p.name} includes`}>
                  {p.includes.map((item) =>
                    item === 'And more' ? (
                      <li key={item} className="pl-7 text-[0.9375rem] text-muted">
                        And more
                      </li>
                    ) : (
                      <li key={item} className="flex items-center gap-3 text-[0.9375rem]">
                        <IconCheck className="h-4 w-4 shrink-0 text-[color:var(--pkg)] opacity-70" />
                        {item}
                      </li>
                    ),
                  )}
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

        {/* add-ons: on top of any package */}
        <div className="panel mt-4 rounded-[16px] p-6 sm:p-8" aria-labelledby="addons-title">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 id="addons-title" className="display text-xl">
              Add-ons
            </h3>
            <p className="text-sm text-muted">Price varies · add to any package</p>
          </div>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Add-ons">
            {ADD_ONS.map((a) => {
              const on = addOns.includes(a)
              return (
                <li key={a}>
                  <button
                    type="button"
                    onClick={() => askAddOn(a)}
                    aria-pressed={on}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm transition-colors duration-150 ${
                      on ? 'border-accent/60 bg-accent/10 text-fg' : 'border-line bg-white/[0.03] text-muted hover:border-white/[0.24] hover:text-fg'
                    }`}
                  >
                    {on && <IconCheck className="h-3.5 w-3.5 text-accent" />}
                    {a}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-xs text-faint">Tap an add-on to include it in your quote request.</p>
        </div>
      </div>
    </section>
  )
}
