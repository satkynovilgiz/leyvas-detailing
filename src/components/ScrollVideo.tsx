import { useEffect, useRef } from 'react'
import { SCROLL_DAMPING } from '../scene/timeline'
import { createFxTimeline } from '../scene/sceneTimeline'
import { fx, sceneState, setScrim } from '../scene/store'

/** Last chapter time; the video spans t = 0 … T_END. */
const T_END = 6

export type VideoKind = 'portrait' | 'landscape'

const SOURCES: Record<VideoKind, string> = {
  portrait: '/video/scroll-mobile',
  landscape: '/video/scroll-landscape',
}

/** Same frame-rate-independent smoothing the 3D camera uses (THREE.MathUtils.damp). */
const damp = (x: number, y: number, lambda: number, dt: number) => x + (y - x) * (1 - Math.exp(-lambda * dt))

/**
 * Pre-rendered stand-in for the WebGL scene (phones, low-end desktops).
 * A muted, inline video whose currentTime follows the scroll chapter t.
 * Every frame is a keyframe, so seeking is a cheap decode, not a GOP replay.
 *
 * One rAF loop: damp t → seek (only when the frame changes) → scrim.
 * It sleeps once t has settled, wakes on scroll, and stops while the tab is hidden.
 */
export function ScrollVideo({ kind, onReady }: { kind: VideoKind; onReady: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const fxTl = createFxTimeline()
    // the car is parked from the first frame (no drive-in in the video)
    fx.carX = 0
    fx.headlights = 1

    let raf = 0
    let last = performance.now()
    let shownTime = -1
    let ready = false

    const frame = (now: number) => {
      raf = 0
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      const target = sceneState.reducedMotion ? 0 : sceneState.tTarget
      let t = damp(sceneState.t, target, SCROLL_DAMPING, dt)
      if (Math.abs(t - target) < 0.0005) t = target
      const moved = t !== sceneState.t
      sceneState.t = t
      if (moved || shownTime < 0) {
        fxTl.seek(t)
        setScrim(fx.scrim)
      }
      const d = v.duration
      if (ready && d > 0) {
        // snap to whole frames (30 fps): no seek unless the picture would change
        const want = Math.round((t / T_END) * d * 30) / 30
        const clamped = Math.min(Math.max(want, 0), d - 0.001)
        if (clamped !== shownTime && !v.seeking) {
          v.currentTime = clamped
          shownTime = clamped
        }
      }
      // keep going while t is still moving or a seek is still pending
      if (moved || v.seeking || (ready && shownTime < 0)) schedule()
    }
    const schedule = () => {
      if (!raf && !document.hidden) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const wake = () => schedule()
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf)
        raf = 0
      } else schedule()
    }

    let revealed = false
    const reveal = () => {
      if (revealed) return
      revealed = true
      ready = true
      onReady()
      schedule()
    }
    const onCanPlay = () => {
      if (v.readyState >= 4) reveal()
    }
    v.addEventListener('canplaythrough', reveal)
    v.addEventListener('canplay', onCanPlay)
    v.addEventListener('seeked', wake)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    document.addEventListener('visibilitychange', onVisibility)
    v.muted = true
    // iOS only buffers a muted inline video after play(): start + pause right away
    v.play().then(() => v.pause(), () => {})
    if (v.readyState >= 4) reveal()
    schedule()

    return () => {
      cancelAnimationFrame(raf)
      fxTl.kill()
      v.removeEventListener('canplaythrough', reveal)
      v.removeEventListener('canplay', onCanPlay)
      v.removeEventListener('seeked', wake)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [kind, onReady])

  const src = SOURCES[kind]
  return (
    <video
      ref={ref}
      className="absolute inset-0 h-full w-full object-cover"
      style={{ objectPosition: kind === 'landscape' ? '72% 50%' : '50% 50%' }}
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden="true"
      tabIndex={-1}
      poster={`${src}-poster.webp`}
    >
      <source src={`${src}.mp4`} type="video/mp4" />
      <source src={`${src}.webm`} type="video/webm" />
    </video>
  )
}
