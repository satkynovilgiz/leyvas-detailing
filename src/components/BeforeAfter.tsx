import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Photo } from '../config/gallery'

/** Drag (or arrow-key) slider comparing two images of the same shot. */
export function BeforeAfter({ before, after, caption, wide }: { before: Photo; after: Photo; caption?: string; wide?: boolean }) {
  const [pos, setPos] = useState(50)
  const box = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  // measured once per drag, not on every pointermove
  const rect = useRef<DOMRect | null>(null)

  const fromEvent = useCallback((clientX: number) => {
    const r = rect.current ?? box.current!.getBoundingClientRect()
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)))
  }, [])

  const down = (e: PointerEvent) => {
    dragging.current = true
    rect.current = box.current!.getBoundingClientRect()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    fromEvent(e.clientX)
  }
  const move = (e: PointerEvent) => dragging.current && fromEvent(e.clientX)
  const up = () => {
    dragging.current = false
    rect.current = null
  }
  const key = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2
    if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - step))
    else if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + step))
    else if (e.key === 'Home') setPos(0)
    else if (e.key === 'End') setPos(100)
    else return
    e.preventDefault()
  }

  return (
    <figure className="m-0">
      <div
        ref={box}
        className={`relative touch-pan-y ${before.width ? '' : wide ? 'aspect-[16/10] lg:aspect-[21/9]' : 'aspect-[16/10]'} overflow-hidden rounded-[12px] select-none`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={before.width && before.height ? { aspectRatio: `${before.width} / ${before.height}` } : undefined}
      >
        <img src={after.src} srcSet={after.srcSet} sizes={wide ? '(min-width: 1280px) 1216px, 100vw' : '(min-width: 1024px) 50vw, 100vw'} alt={after.alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" draggable={false} />
        <img
          src={before.src}
          srcSet={before.srcSet}
          sizes={wide ? '(min-width: 1280px) 1216px, 100vw' : '(min-width: 1024px) 50vw, 100vw'}
          alt={before.alt}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <span className="kicker pointer-events-none absolute top-4 left-4 rounded-full bg-night/75 px-3 py-1.5 text-fg">Before</span>
        <span className="kicker pointer-events-none absolute top-4 right-4 rounded-full bg-night/75 px-3 py-1.5 text-fg">After</span>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-gradient-to-b from-pink to-orange shadow-[0_0_12px_rgb(255_42_109/0.8)]" style={{ left: `${pos}%` }} />
        <div
          role="slider"
          tabIndex={0}
          aria-label="Before and after comparison"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${Math.round(pos)}% before`}
          onKeyDown={key}
          className="absolute top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full border-2 border-pink bg-night/85 shadow-[0_0_18px_rgb(255_42_109/0.6)]"
          style={{ left: `${pos}%` }}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m9 6-6 6 6 6M15 6l6 6-6 6" />
          </svg>
        </div>
      </div>
      {caption && <figcaption className="px-1 pt-3 pb-1 text-sm text-faint">{caption}</figcaption>}
    </figure>
  )
}
