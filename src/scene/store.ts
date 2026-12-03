// Tiny mutable store shared by the DOM and the WebGL scene.
// Nothing here triggers React renders; the scene reads it every frame.

import type { FxName } from './timeline'

type Listener = () => void

export const sceneState = {
  /** smoothed chapter time read by the scene */
  t: 0,
  /** raw chapter time from scroll */
  tTarget: 0,
  /** normalised mouse, -1..1 */
  mouse: { x: 0, y: 0 },
  /** loading progress 0..100 */
  progress: 0,
  /** scene (model + env) is ready to be shown */
  ready: false,
  /** loader finished and the reveal happened */
  revealed: false,
  reducedMotion: false,
  mobile: false,
  /** quality tier, picked ONCE at startup (main.tsx) and never changed */
  quality: 'high' as 'high' | 'low',
  /** poster-only mode: ?lite=1 */
  posterOnly: false,
  /**
   * How the background is drawn, decided at startup (main.tsx):
   *  - 'webgl': the live 3D scene
   *  - 'video': the pre-rendered scroll video (phones, low-memory desktops, or a
   *    desktop that fell back after a slow start / lost WebGL context)
   */
  mode: 'webgl' as 'webgl' | 'video',
  /** render loop paused (tab hidden / settled at the bottom of the page on phones) */
  paused: false,
  /** true while Warmup compiles shaders: hidden effect meshes stay visible */
  warming: false,
  /** engine position relative to the camera, for audio: -1 (left) .. 1 (right) */
  enginePan: 0,
  /** distance attenuation for the engine sound, 0..1 */
  engineGain: 1,
}

/** Current effect values, written by CameraRig, read by scene parts. */
export const fx: Record<FxName, number> & { headlights: number; carX: number } = {
  dirt: 0,
  water: 0,
  foam: 0,
  wet: 0,
  sweep: 0,
  band: 0,
  wheelDirt: 0,
  wheelSpin: 0,
  rimLight: 0,
  cabin: 0,
  underglow: 0,
  spin: 0,
  scrim: 0,
  // intro-driven
  headlights: 0,
  carX: 0,
}

const listeners = new Set<Listener>()
export function subscribe(fn: Listener) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function emit() {
  listeners.forEach((l) => l())
}

export function setProgress(p: number) {
  if (p === sceneState.progress) return
  sceneState.progress = p
  emit()
}
export function setReady() {
  if (sceneState.ready) return
  sceneState.ready = true
  emit()
}
export function setRevealed() {
  if (sceneState.revealed) return
  sceneState.revealed = true
  emit()
}

if (import.meta.env.DEV) {
  ;(window as unknown as { __lb: unknown }).__lb = { sceneState, fx }
}

/** Swap the live scene for the pre-rendered scroll video (too slow, context lost). */
export function setVideoMode(reason: string) {
  if (sceneState.mode === 'video') return
  sceneState.mode = 'video'
  console.info(`[scene] scroll video: ${reason}`)
  emit()
}

/** Keep the static poster only (?lite=1). */
export function setPosterOnly(reason: string) {
  if (sceneState.posterOnly) return
  sceneState.posterOnly = true
  console.info(`[scene] poster only: ${reason}`)
  emit()
}

// ── page scrim ─────────────────────────────────────────────────────────────
// The scrim <div> over the scene is written directly (one element, opacity only)
// instead of through a CSS variable on <html>, which restyled the whole document
// every frame.
let scrimEl: HTMLElement | null = null
let scrimValue = -1
export function registerScrim(el: HTMLElement | null) {
  scrimEl = el
  scrimValue = -1
  if (el) setScrim(fx.scrim)
}
/** Only touches the DOM when the value moved by more than 0.005. */
export function setScrim(v: number) {
  if (!scrimEl || Math.abs(v - scrimValue) <= 0.005) return
  scrimValue = v
  scrimEl.style.opacity = v.toFixed(3)
}
