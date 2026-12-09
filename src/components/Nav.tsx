import { useEffect, useState } from 'react'
import { BUSINESS } from '../config/business'
import { scrollToTarget } from '../lib/scroll'
import { Magnetic } from './ui/Magnetic'
import { Logo } from './ui/Logo'
import { SoundToggle } from './SoundToggle'

const LINKS = [
  { href: '#wash', label: 'Services' },
  { href: '#packages', label: 'Packages' },
  { href: '#gallery', label: 'The Work' },
]

/** Logo left, links right; transparent over the hero, dark once scrolled. */
export function Nav() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 40)
  const [open, setOpen] = useState(false)

  // only re-renders when crossing 40px (not on every scroll event)
  useEffect(() => {
    let cur = window.scrollY > 40
    const on = () => {
      const next = window.scrollY > 40
      if (next !== cur) setScrolled((cur = next))
    }
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    setOpen(false)
    scrollToTarget(href)
    document.querySelector<HTMLElement>(href)?.focus({ preventScroll: true })
  }

  const solid = scrolled || open
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* the dark bar fades in (opacity only) */}
      <div
        className={`absolute inset-0 border-b border-line bg-night/95 transition-opacity duration-300 ${solid ? 'opacity-100' : 'opacity-0'}`}
        aria-hidden="true"
      />
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:h-[4.5rem] sm:px-8">
        <a href="#hero" onClick={(e) => go(e, '#hero')} className="py-2" aria-label={`${BUSINESS.name}, back to top`}>
          <Logo />
        </a>

        <div className="flex items-center gap-2">
          <nav aria-label="Main" className="mr-2 hidden lg:block">
            <ul className="flex items-center gap-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={(e) => go(e, l.href)}
                    className="rounded-full px-3.5 py-2 text-xs font-semibold tracking-[0.16em] text-fg/80 uppercase transition-colors duration-150 hover:text-pink"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <SoundToggle />
          <Magnetic>
            <a href="#book" onClick={(e) => go(e, '#book')} data-sfx="rev" className="btn btn-gold hidden min-h-10 px-5 text-xs sm:inline-flex">
              Book
            </a>
          </Magnetic>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/[0.18] bg-night/50 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative block h-3 w-5" aria-hidden="true">
              <span className={`absolute left-0 h-px w-5 bg-fg transition-transform duration-300 ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 h-px w-5 bg-fg transition-transform duration-300 ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </div>

      <div id="mobile-menu" className="relative border-t border-line bg-night lg:hidden" hidden={!open}>
        <nav aria-label="Mobile">
          <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-3 py-4">
            {[...LINKS, { href: '#book', label: 'Book' }].map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={(e) => go(e, l.href)} className="display block rounded-[10px] px-3 py-2.5 text-[2rem] hover:text-pink">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
