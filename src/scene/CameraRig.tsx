import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { CAMERA_KEYS, FX_KEYS, PARALLAX, SCROLL_DAMPING, type FxName } from './timeline'
import { fx, sceneState } from './store'

type Proxy = Record<string, number>

const right = new THREE.Vector3()

/**
 * Builds one paused GSAP timeline from timeline.ts (camera + every fx track)
 * and seeks it to the smoothed scroll chapter `t` every frame.
 */
function buildTimeline(proxy: Proxy) {
  const tl = gsap.timeline({ paused: true })
  const first = CAMERA_KEYS[0]
  const cam = (k: (typeof CAMERA_KEYS)[number]) => ({
    px: k.position[0],
    py: k.position[1],
    pz: k.position[2],
    tx: k.target[0],
    ty: k.target[1],
    tz: k.target[2],
    fov: k.fov,
    sx: k.shift[0],
    sy: k.shift[1],
    mx: k.shiftMobile[0],
    my: k.shiftMobile[1],
  })
  Object.assign(proxy, cam(first))
  for (let i = 1; i < CAMERA_KEYS.length; i++) {
    const a = CAMERA_KEYS[i - 1]
    const b = CAMERA_KEYS[i]
    tl.to(proxy, { ...cam(b), duration: b.t - a.t, ease: b.ease ?? 'power2.inOut' }, a.t)
  }
  for (const name of Object.keys(FX_KEYS) as FxName[]) {
    const keys = FX_KEYS[name]
    proxy[name] = keys[0][1]
    for (let i = 1; i < keys.length; i++) {
      const [t0] = keys[i - 1]
      const [t1, v1] = keys[i]
      tl.to(proxy, { [name]: v1, duration: Math.max(t1 - t0, 0.0001), ease: 'power1.inOut' }, t0)
    }
  }
  // make sure total duration covers the last chapter
  tl.set({}, {}, CAMERA_KEYS[CAMERA_KEYS.length - 1].t)
  return tl
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const proxy = useMemo<Proxy>(() => ({}), [])
  const tl = useMemo(() => buildTimeline(proxy), [proxy])
  const look = useRef(new THREE.Vector3())
  const par = useRef({ x: 0, y: 0 })

  useEffect(() => () => void tl.kill(), [tl])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const reduced = sceneState.reducedMotion
    const target = reduced ? 0 : sceneState.tTarget
    sceneState.t = THREE.MathUtils.damp(sceneState.t, target, SCROLL_DAMPING, dt)
    if (Math.abs(sceneState.t - target) < 0.0005) sceneState.t = target
    tl.seek(sceneState.t, false)

    for (const name of Object.keys(FX_KEYS) as FxName[]) fx[name] = proxy[name]

    // mouse parallax (desktop pointer only)
    const mx = reduced ? 0 : sceneState.mouse.x
    const my = reduced ? 0 : sceneState.mouse.y
    par.current.x = THREE.MathUtils.damp(par.current.x, mx, PARALLAX.damping, dt)
    par.current.y = THREE.MathUtils.damp(par.current.y, my, PARALLAX.damping, dt)

    camera.position.set(proxy.px, proxy.py, proxy.pz)
    look.current.set(proxy.tx, proxy.ty, proxy.tz)
    // offset perpendicular to the view direction
    right.subVectors(look.current, camera.position).cross(camera.up).normalize()
    camera.position.addScaledVector(right, par.current.x * PARALLAX.x)
    camera.position.y += par.current.y * PARALLAX.y
    camera.lookAt(look.current)

    // keep the car's horizontal framing on portrait screens
    const aspect = size.width / size.height
    let fov = proxy.fov
    if (aspect < 1.5) {
      // portrait phones get a slightly tighter crop (car fills the width)
      const base = aspect < 0.9 ? 1.1 : 1.5
      const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * base)
      fov = Math.min(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / aspect)), 70)
    }
    const portrait = aspect < 0.9
    const sx = portrait ? proxy.mx : proxy.sx
    const sy = portrait ? proxy.my : proxy.sy
    if (camera.fov !== fov) camera.fov = fov
    // screen-space framing shift: move the car right/up without changing the angle
    camera.setViewOffset(size.width, size.height, -sx * size.width, sy * size.height, size.width, size.height)
    camera.updateProjectionMatrix()

    // scrim behind the HTML (CSS var on <html>)
    const s = fx.scrim.toFixed(3)
    if (document.documentElement.style.getPropertyValue('--scene-scrim') !== s) {
      document.documentElement.style.setProperty('--scene-scrim', s)
    }
  }, -1)

  return null
}
