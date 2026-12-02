import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { sceneState, subscribe } from '../scene/store'
import { supportsWebGL } from '../lib/device'

const Experience = lazy(() => import('../scene/Experience'))

function useSceneFlags() {
  return useSyncExternalStore(
    subscribe,
    () => `${sceneState.ready}|${sceneState.revealed}`,
    () => 'false|false',
  )
}

/**
 * Fixed background layer: static poster → WebGL scene (lazy) → scrim.
 * Text and CTAs never wait for any of this.
 */
export function SceneHost({ enabled }: { enabled: boolean }) {
  const [load, setLoad] = useState(false)
  const flags = useSceneFlags()
  const [ready, revealed] = flags.split('|').map((v) => v === 'true')

  useEffect(() => {
    if (!enabled || !supportsWebGL()) return
    let idle = 0
    let timer = 0
    const go = () => setLoad(true)
    const events = ['pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'] as const
    const onIntent = () => {
      events.forEach((e) => window.removeEventListener(e, onIntent))
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(go, { timeout: 600 })
      else go()
    }
    if (sceneState.mobile) {
      // phones: the poster (a render of the same scene) paints instantly; the
      // live 3D only starts once the visitor touches or scrolls, so the page is
      // never blocked while it is still loading and nothing heavy runs for
      // visitors who just call/text and leave.
      events.forEach((e) => window.addEventListener(e, onIntent, { passive: true, once: true }))
    } else {
      timer = window.setTimeout(go, 0)
    }
    return () => {
      events.forEach((e) => window.removeEventListener(e, onIntent))
      clearTimeout(timer)
      if (idle) window.cancelIdleCallback?.(idle)
    }
  }, [enabled])

  const showScene = ready && revealed

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <picture>
        <source media="(max-width: 820px) and (orientation: portrait)" srcSet="/hero-poster-mobile.webp" type="image/webp" />
        <img
          src="/hero-poster.webp"
          alt=""
          width={1920}
          height={1080}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ease-out"
          style={{ opacity: showScene ? 0 : 1, objectPosition: '72% 50%' }}
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      {load && (
        <div
          className="absolute inset-0 transition-opacity duration-[1600ms] ease-out"
          style={{ opacity: showScene ? 1 : 0 }}
        >
          <Suspense fallback={null}>
            <Experience />
          </Suspense>
        </div>
      )}
      {/* legibility scrim driven by the scroll timeline */}
      <div className="absolute inset-0 bg-bg" style={{ opacity: 'var(--scene-scrim)' }} />
      {/* bottom fade so text over the scene always has contrast */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(11_11_12/0.8),transparent_45%)]" />
    </div>
  )
}
