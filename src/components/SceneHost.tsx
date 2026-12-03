import { lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { registerScrim, sceneState, setReady, subscribe } from '../scene/store'
import { ScrollVideo, type VideoKind } from './ScrollVideo'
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
    () => `${sceneState.ready}|${sceneState.revealed}|${sceneState.posterOnly}|${sceneState.mode}`,
    () => 'false|false|false|webgl',
  )
}

/** Portrait screens get the 720x1280 render, everything else the 1280x720 one. */
const videoKind = (): VideoKind => (window.innerHeight > window.innerWidth ? 'portrait' : 'landscape')

/**
 * Fixed background layer: static poster → WebGL scene (lazy) or scroll video → scrim.
 * Text and CTAs never wait for any of this.
 *
 * Phones never mount the <Canvas>: they get the pre-rendered scroll video.
 */
export function SceneHost({ enabled }: { enabled: boolean }) {
  const [webglOk] = useState(supportsWebGL)
  const flags = useSceneFlags()
  const [ready, revealed, posterOnly] = flags.split('|').map((v) => v === 'true')
  const video = flags.endsWith('|video')

  // ── video mode: mount the <video> once the page has loaded ────────────────
  const [videoOn, setVideoOn] = useState(false)
  const [videoReady, setVideoReady] = useState(false)
  const [kind] = useState(videoKind)
  const onVideoReady = useCallback(() => setVideoReady(true), [])
  useEffect(() => {
    if (!enabled || !video || posterOnly) return
    // nothing to compile or load for the loader to wait on
    setReady()
    const go = () => setVideoOn(true)
    if (document.readyState === 'complete') go()
    else window.addEventListener('load', go, { once: true })
    return () => window.removeEventListener('load', go)
  }, [enabled, video, posterOnly])

  // ── webgl mode (desktops only) ───────────────────────────────────────────
  const load = enabled && !video && !posterOnly && webglOk
  useEffect(() => {
    if (load) prefetchAssets()
  }, [load])

  const showScene = !posterOnly && (video ? videoReady && revealed : ready && revealed)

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
      {videoOn && video && !posterOnly && (
        <div
          className="absolute inset-0 transition-opacity duration-[900ms] ease-out"
          style={{ opacity: showScene ? 1 : 0 }}
        >
          <ScrollVideo kind={kind} onReady={onVideoReady} />
        </div>
      )}
      {load && !video && !posterOnly && (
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
