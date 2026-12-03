import { useEffect, useState } from 'react'
import { BUSINESS } from '../config/business'
import { scrollToTarget } from '../lib/scroll'
import { Magnetic } from './ui/Magnetic'
import { SoundToggle } from './SoundToggle'

const LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#packages', label: 'Packages' },
  { href: '#how', label: 'How it works' },
]

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  // only re-renders when crossing 40px (not on every scroll event)
  useEffect(() => {
    let cur = window.scrollY > 40
    setScrolled(cur)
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
    const el = document.querySelector<HTMLElement>(href)
    el?.focus({ preventScroll: true })
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ease-[var(--ease-out)] ${
        scrolled || open ? 'border-line bg-bg' : 'border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#hero" onClick={(e) => go(e, '#hero')} className="display py-2 text-base tracking-normal" aria-label={`${BUSINESS.name}, back to top`}>
          {BUSINESS.name}
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={(e) => go(e, l.href)}
                  className="rounded-[8px] px-3 py-2 text-[0.9375rem] text-muted transition-colors duration-150 hover:bg-white/[0.05] hover:text-fg"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <SoundToggle />
          <Magnetic>
            <a href="#book" onClick={(e) => go(e, '#book')} data-sfx="rev" className="btn btn-primary hidden min-h-10 px-4 text-sm sm:inline-flex">
              Book a detail
            </a>
          </Magnetic>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-[10px] border border-white/[0.14] md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative block h-3 w-5" aria-hidden="true">
              <span className={`absolute left-0 h-px w-5 bg-fg transition-transform duration-300 ease-[var(--ease-out)] ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 h-px w-5 bg-fg transition-transform duration-300 ease-[var(--ease-out)] ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </div>

      {/* mobile menu */}
      <div id="mobile-menu" className="border-t border-line md:hidden" hidden={!open}>
        <nav aria-label="Mobile">
          <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-3 py-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={(e) => go(e, l.href)} className="block rounded-[10px] px-3 py-3 text-[1.0625rem] font-medium hover:bg-white/[0.05]">
                  {l.label}
                </a>
              </li>
            ))}
            <li className="px-0 pt-2">
              <a href="#book" onClick={(e) => go(e, '#book')} className="btn btn-primary w-full">
                Book a detail
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
