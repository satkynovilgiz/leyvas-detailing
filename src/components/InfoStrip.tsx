import { BUSINESS } from '../config/business'
import { Reveal } from './ui/Reveal'
import { IconClock, IconPhone, IconPin, IconStar } from './ui/Icons'

export function InfoStrip() {
  const items = [
    { icon: <IconPin />, label: 'Service area', value: BUSINESS.serviceArea, sub: 'Mobile service. We come to you.' },
    { icon: <IconClock />, label: 'Hours', value: BUSINESS.hours },
    { icon: <IconPhone />, label: 'Call or text', value: BUSINESS.phoneDisplay, href: `tel:${BUSINESS.phoneE164}` },
    { icon: <IconStar />, label: 'Reviews', value: 'Read us on Yelp', href: BUSINESS.yelpUrl, external: true },
  ]
  return (
    <section aria-label="Business info" className="relative py-8 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="panel grid divide-y divide-line overflow-hidden rounded-[20px] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {items.map((it) => {
            const body = (
              <>
                <span className="text-faint">{it.icon}</span>
                <span className="mt-4 block text-[0.8125rem] text-faint">{it.label}</span>
                <span className="mt-1 block text-base font-medium">{it.value}</span>
                {it.sub && <span className="mt-1 block text-sm text-muted">{it.sub}</span>}
              </>
            )
            return it.href ? (
              <a
                key={it.label}
                href={it.href}
                {...(it.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="block p-6 transition-colors duration-150 hover:bg-white/[0.03] sm:p-8"
              >
                {body}
                {it.external && <span className="sr-only"> (opens in a new tab)</span>}
              </a>
            ) : (
              <div key={it.label} className="p-6 sm:p-8">
                {body}
              </div>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}
