import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { sceneState, setReady } from './store'

/**
 * Compile every shader BEFORE the canvas is shown, so scrolling never stalls on a
 * shader compile. Two passes, because the light arch carries a light and a light
 * appearing changes every material's program:
 *   1. normally-hidden parts (water, foam, light arch, underglow) forced visible
 *   2. back to the normal state (arch + its light hidden)
 * each compiled with compileAsync and drawn for real frames (incl. post FX);
 * then the scene is marked ready → SceneHost fades poster → 3D.
 * Mounted inside CarRig, so it only runs once the car itself exists.
 */
export function Warmup() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let alive = true
    const frame = () =>
      new Promise<void>((r) => {
        invalidate()
        requestAnimationFrame(() => r())
      })
    ;(async () => {
      performance.mark('scene:warmup-start')
      sceneState.warming = true
      scene.traverse((o) => {
        if (o.userData.warm) o.visible = true
      })
      try {
        await gl.compileAsync(scene, camera)
      } catch {
        gl.compile(scene, camera)
      }
      await frame()
      await frame()
      // pass 2: normal state (at the top of the page every effect part is hidden)
      sceneState.warming = false
      scene.traverse((o) => {
        if (o.userData.warm) o.visible = false
      })
      try {
        await gl.compileAsync(scene, camera)
      } catch {
        gl.compile(scene, camera)
      }
      performance.mark('scene:compiled')
      await frame()
      await frame()
      performance.mark('scene:warm-frames-done')
      if (alive) setReady()
    })()
    return () => {
      alive = false
    }
  }, [gl, scene, camera, invalidate])
  return null
}

