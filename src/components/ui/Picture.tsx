import type { CSSProperties } from 'react'

type Img = { avif: string; webp: string; src: string; width: number; height: number }

/** Responsive AVIF/WebP picture from an entry in src/config/images.gen.ts. */
export function Picture({
  img,
  alt,
  sizes = '100vw',
  className = '',
  style,
  priority = false,
}: {
  img: Img
  alt: string
  sizes?: string
  className?: string
  style?: CSSProperties
  priority?: boolean
}) {
  return (
    <picture>
      <source type="image/avif" srcSet={img.avif} sizes={sizes} />
      <source type="image/webp" srcSet={img.webp} sizes={sizes} />
      <img
        src={img.src}
        alt={alt}
        width={img.width}
        height={img.height}
        className={className}
        style={style}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        draggable={false}
      />
    </picture>
  )
}
