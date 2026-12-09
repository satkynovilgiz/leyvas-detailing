import { BUSINESS } from '../config/business'
import { Logo } from './ui/Logo'
import { IconInstagram, IconPhone, IconStar } from './ui/Icons'

export function Footer() {
  const link = 'inline-flex items-center gap-2.5 transition-colors duration-150 hover:text-pink'
  return (
    <footer className="relative z-10 border-t border-line bg-night pt-16 pb-10">
      <div className="h-px" aria-hidden="true" />
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div>
          <Logo height={44} />
          <p className="label mt-5 text-muted">Bay Area &amp; surrounding areas</p>
          <p className="mt-2 max-w-sm text-sm text-faint">
            Mobile auto detailing, {BUSINESS.hours}. We come to you.
          </p>
        </div>
        <ul className="flex flex-col gap-3 text-sm text-muted">
          <li>
            <a className={link} href={`tel:${BUSINESS.phoneE164}`}>
              <IconPhone className="h-4 w-4 text-orange" /> {BUSINESS.phoneDisplay}
            </a>
          </li>
          <li>
            <a className={link} href={BUSINESS.instagramUrl} target="_blank" rel="noopener noreferrer">
              <IconInstagram className="h-4 w-4 text-orange" /> {BUSINESS.instagramHandle}
              <span className="sr-only"> on Instagram (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a className={link} href={BUSINESS.yelpUrl} target="_blank" rel="noopener noreferrer">
              <IconStar className="h-4 w-4 text-orange" /> Yelp reviews<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </div>
      <div className="mx-auto mt-14 flex max-w-7xl flex-col gap-2 px-5 text-xs text-faint sm:px-8 md:flex-row md:justify-between">
        <p>
          © {new Date().getFullYear()} {BUSINESS.name}
        </p>
      </div>
    </footer>
  )
}
