import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor, useProgress } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { PosterCapture } from './PosterCapture'
import * as THREE from 'three'
import { Studio } from './Studio'
import { Car } from './Car'
import { CameraRig } from './CameraRig'
import { Effects } from './Effects'
import { CAMERA_KEYS } from './timeline'
import { sceneState, setProgress } from './store'

/**
 * Reduced motion renders on demand. Keep invalidating for a few seconds after
 * mount and after every load/resize so the model, env map and shaders all land
 * in the static frame.
 */
function DemandSettler() {
  const invalidate = useThree((s) => s.invalidate)
  const size = useThree((s) => s.size)
  useEffect(() => {
    if (!sceneState.reducedMotion) return
    let n = 0
    const id = window.setInterval(() => {
      invalidate()
      if (++n > 40) clearInterval(id)
    }, 100)
    const unsub = useProgress.subscribe(() => invalidate())
    return () => {
      clearInterval(id)
      unsub()
    }
  }, [invalidate, size.width, size.height])
  return null
}

/** Mirrors drei's loading progress into our store without React re-renders. */
function ProgressReporter() {
  useEffect(() => {
    const push = ({ progress, active }: { progress: number; active: boolean }) =>
      setProgress(Math.round(active ? Math.min(progress, 99) : progress))
    push(useProgress.getState())
    return useProgress.subscribe(push)
  }, [])
  return null
}

// ?q=high or ?q=low forces a quality tier and turns off auto-scaling (for testing)
const forced = new URLSearchParams(location.search).get('q') as 'high' | 'low' | null

export default function Experience() {
  const mobile = sceneState.mobile
  const [quality, setQuality] = useState<'high' | 'low'>(forced ?? (mobile ? 'low' : 'high'))
  const [dpr, setDpr] = useState(mobile ? 1.25 : Math.min(window.devicePixelRatio, 1.5))
  const [effects, setEffects] = useState(true)
  const reflector = !mobile && quality === 'high'
  const k = CAMERA_KEYS[0]

  return (
    <Canvas
      dpr={dpr}
      frameloop={sceneState.reducedMotion ? 'demand' : 'always'}
      camera={{ position: k.position, fov: k.fov, near: 0.1, far: 80 }}
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
        stencil: false,
      }}
      aria-hidden="true"
      tabIndex={-1}
    >
      <PerformanceMonitor
        bounds={() => [40, 56]}
        flipflops={3}
        onDecline={() => {
          if (forced) return
          // step down: dpr first, then quality, then post FX
          if (dpr > 1.25) setDpr((d) => Math.max(1, d - 0.5))
          else if (quality === 'high') setQuality('low')
          else setEffects(false)
        }}
        onIncline={() => {
          if (!mobile && dpr < Math.min(window.devicePixelRatio, 2)) setDpr((d) => Math.min(d + 0.25, 2))
        }}
        onFallback={() => {
          if (forced) return
          setQuality('low')
          setDpr(1)
        }}
      />
      <ProgressReporter />
      <DemandSettler />
      <Suspense fallback={null}>
        <Studio quality={quality} reflector={reflector} />
        <Car quality={quality} />
        {effects && <Effects quality={quality} />}
      </Suspense>
      <CameraRig />
      {import.meta.env.DEV && <PosterCapture />}
    </Canvas>
  )
}
