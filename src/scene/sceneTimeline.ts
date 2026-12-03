import gsap from 'gsap'
import { CAMERA_KEYS, FX_KEYS, type FxName } from './timeline'
import { fx } from './store'

export type Proxy = Record<string, number>

/**
 * Builds one paused GSAP timeline from timeline.ts (camera + every fx track)
 * and seeks it to the smoothed scroll chapter `t` every frame.
 */
export function buildTimeline(proxy: Proxy) {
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

/**
 * The effect tracks without a camera: used where there is no WebGL scene
 * (the phone scroll video) so the scrim and sound cues still follow `t`.
 */
export function createFxTimeline() {
  const proxy: Proxy = {}
  const tl = buildTimeline(proxy)
  return {
    seek(t: number) {
      tl.seek(t, false)
      for (const name of Object.keys(FX_KEYS) as FxName[]) fx[name] = proxy[name]
    },
    kill: () => void tl.kill(),
  }
}
