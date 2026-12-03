/**
 * DEV ONLY: renders the scroll timeline (t = 0 → 6) frame by frame and hands
 * the frames to the dev server, which encodes the phone / low-end scroll videos
 * with ffmpeg (see videoExport in vite.config.ts).
 *
 *   http://localhost:5173/?render=portrait    → public/video/scroll-mobile.*
 *   http://localhost:5173/?render=landscape   → public/video/scroll-landscape.*
 *
 * Desktop-quality look (q=high, reflections, bloom), dpr 1, fixed size.
 */
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { fx, sceneState, setRevealed } from '../scene/store'

const Experience = lazy(() => import('../scene/Experience'))

export const VIDEO_RENDER = {
  fps: 30,
  seconds: 9,
  portrait: { w: 720, h: 1280, name: 'scroll-mobile' },
  landscape: { w: 1280, h: 720, name: 'scroll-landscape' },
}

type Kind = 'portrait' | 'landscape'

/** Inside the Canvas, after post-processing (priority 3): one captured frame per step. */
function FrameStepper({ kind, onStatus }: { kind: Kind; onStatus: (s: string) => void }) {
  const total = VIDEO_RENDER.fps * VIDEO_RENDER.seconds
  const st = useRef({ phase: 'intro' as 'intro' | 'settle' | 'step' | 'busy' | 'done', i: 0, settle: 0, warm: 0 })

  const setT = (i: number) => {
    const t = (i / (total - 1)) * 6
    sceneState.t = sceneState.tTarget = t
  }

  useFrame(({ gl, clock }) => {
    const s = st.current
    sceneState.mouse.x = sceneState.mouse.y = 0
    if (s.phase === 'intro') {
      if (!sceneState.ready || fx.carX < -0.001 || fx.headlights < 0.999) return
      s.phase = 'settle'
      s.settle = clock.elapsedTime
      setT(0)
      return
    }
    if (s.phase === 'settle') {
      if (clock.elapsedTime - s.settle > 1.5) s.phase = 'step'
      return
    }
    if (s.phase !== 'step') return
    // two rendered frames per step so particles and damped effects advance
    if (s.warm++ < 1) return
    s.warm = 0
    s.phase = 'busy'
    const i = s.i
    // the first frame doubles as the <video> poster (webp, made by the browser)
    if (i === 0) {
      gl.domElement.toBlob((b) => b && fetch(`/__frame?kind=${kind}&poster=1`, { method: 'POST', body: b }), 'image/webp', 0.82)
    }
    gl.domElement.toBlob(
      (blob) => {
        if (!blob) return
        fetch(`/__frame?kind=${kind}&i=${i}`, { method: 'POST', body: blob }).then(async (r) => {
          if (!r.ok) {
            onStatus('frame upload failed: ' + (await r.text()))
            return
          }
          onStatus(`frame ${i + 1} / ${total}`)
          if (i + 1 >= total) {
            s.phase = 'done'
            onStatus('encoding…')
            const res = await fetch(`/__encode?kind=${kind}&fps=${VIDEO_RENDER.fps}`, { method: 'POST' })
            onStatus((res.ok ? 'done: ' : 'encode failed: ') + (await res.text()))
            return
          }
          s.i = i + 1
          setT(s.i)
          s.phase = 'step'
        })
      },
      'image/png',
    )
  }, 3)
  return null
}

export default function VideoRender() {
  const kind: Kind = new URLSearchParams(location.search).get('render') === 'landscape' ? 'landscape' : 'portrait'
  const { w, h } = VIDEO_RENDER[kind]
  const [status, setStatus] = useState('loading scene…')
  const [ok, setOk] = useState(false)

  useEffect(() => {
    // desktop look regardless of the window running this page
    sceneState.quality = 'high'
    sceneState.mobile = false
    sceneState.reducedMotion = false
    setRevealed()
    fetch(`/__frame?kind=${kind}&reset=1`, { method: 'POST' }).then(() => setOk(true))
  }, [kind])

  return (
    <div style={{ background: '#000', minHeight: '100vh', color: '#fff', font: '14px system-ui' }}>
      <p style={{ position: 'fixed', top: 8, left: w + 16, margin: 0 }} role="status">
        {kind} {w}×{h}: {status}
      </p>
      <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden' }}>
        {ok && (
          <Suspense fallback={null}>
            <Experience capture>
              <FrameStepper kind={kind} onStatus={setStatus} />
            </Experience>
          </Suspense>
        )}
      </div>
    </div>
  )
}
