import type { ReactNode } from 'react'
import { ADD_ONS, PACKAGES, type AddOn, type PackageId } from '../config/business'
import { useBooking } from '../state/booking'
import { IMAGES } from '../config/images.gen'
import { PACKAGE_ART } from '../config/vice'
import { Picture } from './ui/Picture'
import { page } from '../state/page'
import { scrollToTarget } from '../lib/scroll'
import { SplitHeading } from './ui/SplitHeading'
import { Reveal } from './ui/Reveal'
import { Magnetic } from './ui/Magnetic'
import {
  IconArrowUpRight,
  IconCheck,
  IconHeadlight,
  IconPolisher,
  IconShield,
  IconSparkle,
  IconSun,
  IconVacuum,
  IconWind,
} from './ui/Icons'

const ADD_ON_ICONS: Record<AddOn, ReactNode> = {
  'Paint correction': <IconPolisher />,
  'Interior UV protectant coat': <IconSun />,
  'Ceramic coating': <IconShield />,
  Extraction: <IconVacuum />,
  'Headlight restoration': <IconHeadlight />,
  'Odor removal': <IconWind />,
  Polishing: <IconSparkle />,
}

/** "Select your detail": three tiers like a mission-select screen, then the add-ons. */
type Img = { avif: string; webp: string; src: string; width: number; height: number }

/** Card art, or a metal-coloured placeholder of the same size so the cards line up. */
function PackageArt({ id }: { id: PackageId }) {
  const img = (IMAGES.packages as Partial<Record<PackageId, Img>>)[id]
  return (
    <div className="pointer-events-none relative -mx-2 -mt-2 aspect-[16/10] overflow-hidden rounded-[12px] border border-white/[0.08] sm:-mx-4 sm:-mt-4">
      {img ? (
        <>
          <Picture
            img={img}
            alt={PACKAGE_ART[id].alt}
            sizes="(min-width: 768px) 30vw, 92vw"
            className="h-full w-full object-cover"
            style={{ objectPosition: PACKAGE_ART[id].position }}
          />
          {/* tint toward the card so the art sits in it */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(21_11_29/0.7))]" />
        </>
      ) : (
        <div
          className="grid h-full w-full place-items-center bg-[radial-gradient(80%_90%_at_50%_100%,color-mix(in_srgb,var(--pkg)_32%,transparent),transparent_70%),linear-gradient(180deg,#1d1028,#150b1d)]"
          aria-hidden="true"
        >
          <span className="text-[color:var(--pkg)] opacity-60">
            <IconSparkle className="h-14 w-14" />
          </span>
        </div>
      )}
    </div>
  )
}

export function Packages() {
  const { pkg, setPkg, addOns, toggleAddOn } = useBooking()
  const quote = (id: PackageId) => {
    setPkg(id)
    scrollToTarget('#book')
    // move keyboard focus to the preselected field once we arrive
    window.setTimeout(() => document.getElementById('f-package')?.focus({ preventScroll: true }), 900)
  }

  return (
    <section
      id="packages"
      tabIndex={-1}
      aria-labelledby="packages-title"
      className="relative bg-night pt-24 pb-12 outline-none sm:pt-32 sm:pb-16"
      style={{ marginTop: page.reducedMotion ? undefined : '-100svh', zIndex: 10 }}
    >
      {/* sunset horizon behind the cards */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(70%_60%_at_50%_0%,rgb(255_42_109/0.18),rgb(155_47_160/0.1)_45%,transparent_75%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="kicker">Packages</p>
          <SplitHeading id="packages-title" className="display mt-4 text-[clamp(3.25rem,8vw,6.5rem)]" wordClass="grad-text">
            Select your detail
          </SplitHeading>
          <p className="mx-auto mt-5 max-w-[34rem] leading-7 text-muted">
            Every car is different, so every package is quoted for your vehicle. Pick a tier, then get a quote.
          </p>
        </div>

        <Reveal className="mt-14 grid gap-5 md:grid-cols-3 md:items-stretch" y={60} stagger={0.1}>
          {PACKAGES.map((p, i) => {
            const selected = pkg === p.id
            return (
              // Reveal animates this wrapper, so the card's own (CSS) scale stays free
              <div key={p.id} className="h-full">
              <article
                className="pkg-card flex h-full flex-col p-6 sm:p-8"
                data-selected={selected}
                style={{ '--pkg': p.accent } as React.CSSProperties}
                aria-labelledby={`pkg-${p.id}`}
              >
                {/* the whole card selects the tier */}
                <button
                  type="button"
                  onClick={() => setPkg(p.id)}
                  aria-pressed={selected}
                  aria-label={`Select the ${p.name} package`}
                  data-sfx="click"
                  className="absolute inset-0 z-0 rounded-[inherit]"
                />
                <PackageArt id={p.id} />
                <div className="pointer-events-none relative mt-5 flex items-center justify-between gap-3">
                  <span className="kicker text-faint">Tier {String(i + 1).padStart(2, '0')}</span>
                  {p.badge && (
                    <span className="rounded-full border border-[color:var(--pkg)]/50 px-2.5 py-0.5 text-[0.6875rem] font-semibold tracking-[0.14em] text-[color:var(--pkg)] uppercase">
                      {p.badge}
                    </span>
                  )}
                </div>
                <h3 id={`pkg-${p.id}`} className="pkg-title display pointer-events-none relative mt-6 text-[clamp(3.5rem,6vw,4.75rem)]">
                  {p.name}
                </h3>
                <p className="pointer-events-none relative mt-2 text-sm text-muted">Contact us for a quote</p>
                <div className="pointer-events-none relative my-6 h-px bg-gradient-to-r from-[color:var(--pkg)]/50 to-transparent" />
                <ul className="pointer-events-none relative flex flex-1 flex-col gap-3" aria-label={`${p.name} includes`}>
                  {p.includes.map((item) =>
                    item === 'And more' ? (
                      <li key={item} className="pl-7 text-[0.9375rem] text-muted">
                        And more
                      </li>
                    ) : (
                      <li key={item} className="flex items-center gap-3 text-[0.9375rem]">
                        <IconCheck className="h-4 w-4 shrink-0 text-[color:var(--pkg)]" />
                        {item}
                      </li>
                    ),
                  )}
                </ul>
                <div className="relative z-10 mt-8">
                  <Magnetic strength={0.2}>
                    <button
                      type="button"
                      onClick={() => quote(p.id)}
                      className={`btn w-full ${selected ? 'btn-gold' : 'btn-ghost'}`}
                      aria-label={`Get a quote for the ${p.name} package`}
                    >
                      Get a quote <IconArrowUpRight />
                    </button>
                  </Magnetic>
                </div>
              </article>
              </div>
            )
          })}
        </Reveal>

        {/* add-ons: on top of any package */}
        <div id="addons" className="mt-20" aria-labelledby="addons-title">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div>
              <p className="kicker">Extras</p>
              <h3 id="addons-title" className="display mt-3 text-[clamp(2.5rem,5vw,3.75rem)]">
                <span className="grad-text">Add-ons</span>
              </h3>
            </div>
            <p className="label">Price varies · add to any package</p>
          </div>
          <Reveal className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7" y={24} stagger={0.05}>
            {ADD_ONS.map((a) => {
              const on = addOns.includes(a)
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAddOn(a)}
                  aria-pressed={on}
                  className={`group flex min-h-28 flex-col justify-between gap-4 rounded-[14px] border p-4 text-left text-sm font-medium transition-colors duration-150 ${
                    on
                      ? 'border-pink/80 bg-pink/[0.12] text-fg shadow-[0_0_24px_rgb(255_42_109/0.3)]'
                      : 'border-white/[0.1] bg-white/[0.03] text-muted hover:border-orange/70 hover:text-fg'
                  }`}
                >
                  <span className={`flex items-center justify-between ${on ? 'text-pink' : 'text-orange'}`}>
                    {ADD_ON_ICONS[a]}
                    {on && <IconCheck className="h-4 w-4" />}
                  </span>
                  <span className="leading-5">{a}</span>
                </button>
              )
            })}
          </Reveal>
          <p className="mt-4 text-xs text-faint">Tap an add-on to include it in your quote request.</p>
        </div>
      </div>
    </section>
  )
}
