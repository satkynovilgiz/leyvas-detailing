import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor, useProgress } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { PosterCapture } from './PosterCapture'
import * as THREE from 'three'
import { Studio } from './Studio'
import { Car } from './Car'
import { CameraRig } from './CameraRig'
import { Effects } from './Effects'
import { CAMERA_KEYS } from './timeline'
import gsap from 'gsap'
import { emit, sceneState, setProgress, setVideoMode, subscribe } from './store'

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

/**
 * Stops the render loop when nothing needs drawing: tab hidden, poster-only, or
 * (phones) once the camera has settled on the last chapter (Booking / Footer),
 * where the scene sits behind the scrim and panels. Resumes as soon as needed.
 * Runs on the GSAP ticker so it keeps checking while the canvas is paused.
 */
function FrameGate() {
  const setFrameloop = useThree((s) => s.setFrameloop)
  useEffect(() => {
    const base = sceneState.reducedMotion ? 'demand' : 'always'
    let cur: 'always' | 'demand' | 'never' = base
    const check = () => {
      const atEnd =
        sceneState.mobile && sceneState.tTarget >= 5.98 && Math.abs(sceneState.t - sceneState.tTarget) < 0.002
      const want = document.hidden || sceneState.posterOnly || atEnd ? 'never' : base
      if (want === cur) return
      cur = want
      setFrameloop(want)
      sceneState.paused = want === 'never'
      emit()
    }
    gsap.ticker.add(check)
    document.addEventListener('visibilitychange', check)
    return () => {
      gsap.ticker.remove(check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [setFrameloop])
  return null
}

/**
 * Safety net: if the first 4 s after the scene is shown average under 45 fps,
 * the device can't run it smoothly: swap to the pre-rendered scroll video.
 */
const MIN_FPS = 45
const GUARD_SECONDS = 4
function FpsGuard() {
  const acc = useRef({ start: 0, frames: 0, done: false })
  useFrame(() => {
    const a = acc.current
    if (a.done || sceneState.reducedMotion || !(sceneState.ready && sceneState.revealed)) return
    const now = performance.now()
    if (document.hidden) {
      a.start = 0
      return
    }
    if (!a.start) {
      // skip the first frame (it can include the fade-in's first composite)
      a.start = now
      a.frames = 0
      return
    }
    a.frames++
    const sec = (now - a.start) / 1000
    if (sec >= GUARD_SECONDS) {
      a.done = true
      const fps = a.frames / sec
      if (fps < MIN_FPS) setVideoMode(`average ${fps.toFixed(1)} fps in the first ${GUARD_SECONDS} s`)
    }
  })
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

/**
 * Performance policy (one-way, never oscillates):
 *  - quality tier is fixed at startup (sceneState.quality), so heavy parts
 *    (car prep, particles, env map, composer) are built exactly once
 *  - on sustained low fps: lower dpr in 0.25 steps (max twice, never back up),
 *    then drop the expensive post effects (bloom, CA) once
 */
const DPR_STEPS = 2

/** `capture`: dev video render (fixed dpr 1, no fps safety nets that would change the look). */
export default function Experience({ children, capture = false }: { children?: React.ReactNode; capture?: boolean } = {}) {
  const mobile = sceneState.mobile
  const quality = sceneState.quality
  const [dpr, setDpr] = useState(() => (mobile || capture ? 1 : Math.min(window.devicePixelRatio, 1.5)))
  const [effects, setEffects] = useState(true)
  const steps = useRef(0)
  // only judge fps once the scene has been on screen for 2 s (loading, shader
  // warm-up and the reveal fade would otherwise read as "slow")
  const [monitor, setMonitor] = useState(false)
  useEffect(() => {
    let t = 0
    const check = () => {
      if (!t && sceneState.ready && sceneState.revealed) t = window.setTimeout(() => setMonitor(true), 2000)
    }
    check()
    const unsub = subscribe(check)
    return () => {
      unsub()
      clearTimeout(t)
    }
  }, [])
  const dprRef = useRef(dpr)
  const reflector = !mobile && quality === 'high'
  const k = CAMERA_KEYS[0]

  const decline = () => {
    if (steps.current < DPR_STEPS && dprRef.current > 1) {
      steps.current++
      performance.mark('scene:decline-dpr')
      setDpr((d) => {
        const next = Math.max(1, d - 0.25)
        dprRef.current = next
        return next
      })
    } else {
      performance.mark('scene:effects-off')
      setEffects(false)
    }
  }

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
      onCreated={({ gl }) => {
        // the WebGL context can be dropped when memory runs out: switch to the video
        gl.domElement.addEventListener('webglcontextlost', () => setVideoMode('WebGL context lost'), { once: true })
      }}
      aria-hidden="true"
      tabIndex={-1}
    >
      {!capture && monitor && effects && <PerformanceMonitor bounds={() => (mobile ? [50, 58] : [40, 56])} onDecline={decline} />}
      <ProgressReporter />
      {!capture && <FrameGate />}
      {!capture && <FpsGuard />}
      <DemandSettler />
      <Suspense fallback={null}>
        <Studio quality={quality} reflector={reflector} />
        <Car quality={quality} />
        <Effects quality={quality} minimal={!effects} />
      </Suspense>
      <CameraRig />
      {import.meta.env.DEV && <PosterCapture />}
      {children}
    </Canvas>
  )
}
