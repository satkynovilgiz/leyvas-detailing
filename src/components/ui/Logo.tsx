import { BUSINESS } from '../../config/business'
import { IMAGES } from '../../config/images.gen'

/** The owner's logo (images/logo.png → npm run images), or a gold wordmark until then. */
export function Logo({ className = '', height = 36 }: { className?: string; height?: number }) {
  const logo = IMAGES.logo as { src: string; webp: string; width: number; height: number } | null
  if (logo) {
    return (
      <picture>
        <source type="image/webp" srcSet={logo.webp} />
        <img
          src={logo.src}
          alt={BUSINESS.name}
          height={height}
          width={Math.round((logo.width / logo.height) * height)}
          style={{ height }}
          className={`w-auto ${className}`}
        />
      </picture>
    )
  }
  return (
    <span className={`inline-flex items-baseline gap-1.5 leading-none ${className}`}>
      <span className="font-display text-[1.5rem] tracking-[0.04em] text-gold uppercase">Leyva's</span>
      <span className="text-[0.625rem] font-semibold tracking-[0.32em] text-fg/80 uppercase">Detailing</span>
    </span>
  )
}
