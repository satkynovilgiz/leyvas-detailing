import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { registerScrim, sceneState, subscribe } from '../scene/store'
import { MODEL_PATH, MODEL_PATH_MOBILE } from '../scene/modelConfig'
import { supportsWebGL } from '../lib/device'

const loadExperience = () => import('../scene/Experience')
const Experience = lazy(loadExperience)

/** Warm the HTTP cache for the big files while the JS chunk loads. */
function prefetchAssets() {
  const low = sceneState.quality === 'low'
  for (const url of [low ? MODEL_PATH_MOBILE : MODEL_PATH, low ? '/hdri/studio_small_03_256.hdr' : '/hdri/studio_small_03_1k.hdr']) {
    fetch(url).catch(() => {})
  }
  loadExperience().catch(() => {})
}

function useSceneFlags() {
  return useSyncExternalStore(
    subscribe,
    () => `${sceneState.ready}|${sceneState.revealed}|${sceneState.posterOnly}`,
    () => 'false|false|false',
  )
}

/**
 * Fixed background layer: static poster → WebGL scene (lazy) → scrim.
 * Text and CTAs never wait for any of this.
 */
export function SceneHost({ enabled }: { enabled: boolean }) {
  const [load, setLoad] = useState(false)
  const flags = useSceneFlags()
  const [ready, revealed, posterOnly] = flags.split('|').map((v) => v === 'true')

  useEffect(() => {
    if (!enabled || sceneState.posterOnly || !supportsWebGL()) return
    let idle = 0
    let timer = 0
    const go = () => {
      prefetchAssets()
      setLoad(true)
    }
    // phones: the poster (a render of the same scene) shows first; the 3D loads in
    // the background after the page has loaded and the main thread is idle, and is
    // only revealed once its shaders are compiled (see Warmup in Experience.tsx).
    // Nothing heavy ever runs inside a touch or scroll handler.
    const afterLoad = () => {
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(go, { timeout: 1500 })
      else timer = window.setTimeout(go, 1500)
    }
    if (!sceneState.mobile) timer = window.setTimeout(go, 0)
    else if (document.readyState === 'complete') afterLoad()
    else window.addEventListener('load', afterLoad, { once: true })
    return () => {
      window.removeEventListener('load', afterLoad)
      clearTimeout(timer)
      if (idle) window.cancelIdleCallback?.(idle)
    }
  }, [enabled])

  const showScene = ready && revealed && !posterOnly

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
      {load && !posterOnly && (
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
      <div ref={registerScrim} className="absolute inset-0 bg-bg" style={{ opacity: 0 }} />
      {/* bottom fade so text over the scene always has contrast */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(11_11_12/0.8),transparent_45%)]" />
    </div>
  )
}
