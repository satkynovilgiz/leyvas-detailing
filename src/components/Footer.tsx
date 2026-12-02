import { BUSINESS, MODEL_CREDIT } from '../config/business'
import { IconInstagram, IconPhone, IconStar } from './ui/Icons'

export function Footer() {
  return (
    <footer className="relative border-t border-line bg-bg/85 py-16 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="display text-base">{BUSINESS.name}</p>
          <p className="mt-3 max-w-sm text-sm text-muted">
            Mobile auto detailing in {BUSINESS.serviceArea}, {BUSINESS.hours}
          </p>
        </div>
        <ul className="flex flex-col gap-3 text-sm text-muted">
          <li>
            <a className="inline-flex items-center gap-2 transition-colors duration-150 hover:text-fg" href={BUSINESS.instagramUrl} target="_blank" rel="noopener noreferrer">
              <IconInstagram className="h-4 w-4" /> {BUSINESS.instagramHandle}
              <span className="sr-only"> on Instagram (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a className="inline-flex items-center gap-2 transition-colors duration-150 hover:text-fg" href={BUSINESS.yelpUrl} target="_blank" rel="noopener noreferrer">
              <IconStar className="h-4 w-4" /> Yelp reviews<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a className="inline-flex items-center gap-2 transition-colors duration-150 hover:text-fg" href={`tel:${BUSINESS.phoneE164}`}>
              <IconPhone className="h-4 w-4" /> {BUSINESS.phoneDisplay}
            </a>
          </li>
        </ul>
      </div>
      <div className="mx-auto mt-12 flex max-w-7xl flex-col gap-2 px-5 text-xs text-faint sm:px-8 md:flex-row md:justify-between">
        <p>
          © {new Date().getFullYear()} {BUSINESS.name}
        </p>
        <p>
          3D model: “
          <a className="underline underline-offset-2 hover:text-muted" href={MODEL_CREDIT.source} target="_blank" rel="noopener noreferrer">
            {MODEL_CREDIT.title}
          </a>
          ” by {MODEL_CREDIT.author}, licensed{' '}
          <a className="underline underline-offset-2 hover:text-muted" href={MODEL_CREDIT.licenseUrl} target="_blank" rel="noopener noreferrer">
            {MODEL_CREDIT.license}
          </a>
          ; recoloured, logos removed, compressed.
        </p>
      </div>
    </footer>
  )
}
