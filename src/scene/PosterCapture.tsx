import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { fx, sceneState } from './store'

/**
 * DEV ONLY. With ?capture=desktop|mobile in the URL, waits until the car has
 * arrived, then saves the canvas as the static hero poster (see vite.config.ts).
 * Runs after the post-processing pass (priority 2) so bloom etc. are included.
 */
export function PosterCapture() {
  const mode = new URLSearchParams(location.search).get('capture')
  const state = useRef<'wait' | 'busy' | 'done'>('wait')
  const settled = useRef(0)

  useFrame(({ gl, clock }) => {
    if (!mode || state.current !== 'wait') return
    if (!sceneState.revealed || fx.carX < -0.001 || fx.headlights < 0.999) return
    sceneState.mouse.x = 0
    sceneState.mouse.y = 0
    if (!settled.current) settled.current = clock.elapsedTime
    if (clock.elapsedTime - settled.current < 2) return
    state.current = 'busy'
    const name = mode === 'mobile' ? 'hero-poster-mobile.webp' : 'hero-poster.webp'
    gl.domElement.toBlob(
      (blob) => {
        if (!blob) return
        fetch(`/__capture?name=${name}`, { method: 'POST', body: blob })
          .then((r) => r.text())
          .then((t) => {
            console.info('[capture]', t, blob.size)
            state.current = 'done'
          })
      },
      'image/webp',
      0.86,
    )
  }, 2)

  return null
}
