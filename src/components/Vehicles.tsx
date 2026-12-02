import { VEHICLES } from '../config/business'
import { SplitHeading } from './ui/SplitHeading'
import { Reveal } from './ui/Reveal'

export function Vehicles() {
  return (
    <section aria-labelledby="vehicles-title" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="label mb-4">Vehicles we detail</p>
        <SplitHeading id="vehicles-title" className="display max-w-3xl text-[clamp(1.75rem,3.6vw,2.75rem)]">
          From daily drivers to exotics
        </SplitHeading>
        <Reveal y={12} stagger={0.05}>
          <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
            {VEHICLES.map((v) => (
              <li key={v} className="border-t border-line pt-4 text-[0.9375rem] text-muted">
                {v}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
