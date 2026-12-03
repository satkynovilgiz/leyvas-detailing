/**
 * Site sound: public API + the link between the page/scene and the synth.
 *
 *  - OFF by default; the nav "Sound" toggle turns it on (choice remembered).
 *  - The AudioContext is created inside the user's click (never autoplays).
 *  - Phones never run the procedural synth: MobilePlayer plays the pre-rendered
 *    files as one-shots at chapter changes.
 *  - The synth code is lazy-loaded on first enable.
 *  - Engine rpm follows scroll velocity; voices follow the 3D chapters.
 *  - Fully STOPS (AudioContext suspended, no audio thread work) when muted, while
 *    the tab is hidden, and while the 3D scene is paused. One-shots (form submit,
 *    clicks) briefly wake it while the scene is paused.
 *  - Falls back to pre-rendered files when Web Audio is missing.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { fx, sceneState, subscribe as subscribeScene } from '../scene/store'
import { INTRO } from '../scene/timeline'
import type { AudioEngine, Drive } from './AudioEngine'
import type { FilePlayer } from './FilePlayer'
import type { MobilePlayer } from './MobilePlayer'
import { ENGINE, FADE, MOBILE_CHAPTER_SOUNDS, SOUND_DEFS, SPARKLE_BELL_AT, STORAGE_KEY, WHOOSH_AT, type SoundName } from './sounds.config'

gsap.registerPlugin(ScrollTrigger)

type Listener = () => void
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l())

const state = {
  enabled: false,
  chosen: false,
  loaded: false,
  hidden: false,
  revealPlayed: false,
  arrivalPlayed: false,
}

let ctx: AudioContext | null = null
let eng: AudioEngine | null = null
let files: FilePlayer | null = null
let mob: MobilePlayer | null = null
let loading: Promise<void> | null = null

// ── persistence ─────────────────────────────────────────────────────────────
function readPref(): 'on' | 'off' | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'on' || v === 'off' ? v : null
  } catch {
    return null
  }
}
function writePref(v: 'on' | 'off') {
  try {
    localStorage.setItem(STORAGE_KEY, v)
  } catch {
    /* private mode etc. */
  }
}
state.chosen = readPref() !== null

// ── engine boot ─────────────────────────────────────────────────────────────
/** Must run synchronously inside a user gesture (Safari/iOS unlock). */
function unlock() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (AC) {
      try {
        ctx = new AC({ latencyHint: 'interactive' })
      } catch {
        ctx = null
      }
    }
  }
  ctx?.resume().catch(() => {})
}

function load() {
  if (loading) return loading
  loading = (async () => {
    if (ctx && sceneState.mobile) {
      const { MobilePlayer } = await import('./MobilePlayer')
      mob = new MobilePlayer(ctx)
      mob.start()
    } else if (ctx) {
      const { AudioEngine } = await import('./AudioEngine')
      eng = new AudioEngine(ctx)
      eng.start()
    } else {
      const { FilePlayer } = await import('./FilePlayer')
      files = new FilePlayer()
      files.start()
    }
    state.loaded = true
    emit()
  })()
  return loading
}

function setMaster(on: boolean, seconds = FADE.master) {
  if (eng) eng.setMaster(on ? 1 : 0, seconds)
  if (mob) mob.setMaster(on ? 1 : 0, seconds)
  if (files) files.setMaster(on ? 1 : 0)
}

// ── run / sleep ─────────────────────────────────────────────────────────────
/** Continuous sound only runs while enabled, visible and the scene is live. */
const shouldRun = () => state.enabled && !state.hidden && !sceneState.paused
let sleepTimer = 0
let wakeUntil = 0

/** Bring the audio graph in line with shouldRun(): fade + suspend, or resume + fade in. */
function sync(fade = 0.4) {
  if (!state.loaded) return
  clearTimeout(sleepTimer)
  if (shouldRun() || performance.now() < wakeUntil) {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})
    setMaster(true, 0.6)
    return
  }
  setMaster(false, fade)
  // after the fade: suspend the context → every voice stops, no CPU used
  sleepTimer = window.setTimeout(() => {
    if (!shouldRun() && performance.now() >= wakeUntil) ctx?.suspend().catch(() => {})
  }, fade * 1000 + 80)
}

/** Let a one-shot be heard while continuous sound is asleep (scene paused). */
function wake(ms: number) {
  wakeUntil = Math.max(wakeUntil, performance.now() + ms)
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})
  setMaster(true, 0.05)
  clearTimeout(sleepTimer)
  sleepTimer = window.setTimeout(() => sync(0.3), ms)
}

async function start(withStartup: boolean) {
  await load()
  if (!state.enabled) return
  if (sceneState.paused && !state.hidden) wake(withStartup ? 3500 : 1500)
  else sync()
  if (withStartup) play('engineStart')
  maybeReveal()
  maybeArrival()
}

function play(name: SoundName, o: { volume?: number; speed?: number } = {}) {
  if (!state.enabled || !state.loaded || state.hidden) return
  if (sceneState.paused && performance.now() >= wakeUntil) wake(name === 'engineStart' ? 3500 : 1500)
  if (eng) eng.play(name, o)
  else if (mob) mob.play(name, o)
  else files?.play(name, o)
}

// ── public API ──────────────────────────────────────────────────────────────
export const sound = {
  get enabled() {
    return state.enabled
  },
  get loaded() {
    return state.loaded
  },
  get chosen() {
    return state.chosen
  },
  subscribe(fn: Listener) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  /** Call from a user gesture (click / key) only. */
  setEnabled(on: boolean) {
    state.enabled = on
    state.chosen = true
    writePref(on ? 'on' : 'off')
    if (on) {
      unlock()
      start(true)
    } else sync(0.4)
    emit()
  },
  toggle() {
    sound.setEnabled(!state.enabled)
  },
  play,
}

// ── scene-driven moments ────────────────────────────────────────────────────
function maybeReveal() {
  if (state.revealPlayed || !state.enabled || !state.loaded || !sceneState.revealed) return
  state.revealPlayed = true
  play('bassHit')
}

function maybeArrival() {
  if (state.arrivalPlayed || !state.enabled || !state.loaded || !sceneState.revealed) return
  state.arrivalPlayed = true
  // only while the car is actually still driving in
  if (sceneState.reducedMotion || fx.carX > -0.5) return
  const t0 = performance.now()
  const at = (sec: number, fn: () => void) => setTimeout(fn, Math.max(0, sec * 1000 - (performance.now() - t0)))
  at(INTRO.headlightsDelay, () => play('headlightsOn'))
  at(INTRO.driveDelay, () => play('driveIn'))
}

// ── per-frame drive ─────────────────────────────────────────────────────────
let velocity = 0
let speed = 0

function chapterLevel(t: number) {
  const k = ENGINE.levelByChapter
  if (t <= k[0][0]) return k[0][1]
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const [t0, a] = k[i - 1]
      const [t1, b] = k[i]
      return a + (b - a) * ((t - t0) / (t1 - t0))
    }
  }
  return k[k.length - 1][1]
}

function drive(): Drive {
  const reduced = sceneState.reducedMotion
  const s = reduced ? 0 : speed
  // engine fades in as the car arrives (the drive-in voice covers the approach)
  const arrive = reduced ? 1 : Math.pow(Math.max(0, 1 + fx.carX / Math.abs(INTRO.startX)), 4)
  return {
    rpm: ENGINE.idleRpm + (ENGINE.maxRpm - ENGINE.idleRpm) * Math.pow(s, 0.85),
    engineLevel: sceneState.revealed ? chapterLevel(sceneState.t) * arrive * sceneState.engineGain : 0,
    pan: sceneState.enginePan,
    muffle: fx.cabin,
    wash: fx.water,
    washSpeed: s,
    foam: Math.max(fx.foam * 0.8, fx.wet * (1 - fx.sweep) * 0.5),
    polish: fx.band,
    shimmer: fx.band,
    sweep: fx.sweep,
    ambient: 1,
  }
}

let prevSweep = 0
function tick(_time: number, deltaMs: number) {
  const dt = Math.min(deltaMs / 1000, 0.1)
  velocity *= Math.exp(-dt * 6)
  const target = Math.min(1, Math.abs(velocity) / ENGINE.redlineVelocity)
  speed += (target - speed) * (1 - Math.exp(-dt * 8))
  if (!state.enabled || !state.loaded) return
  const d = drive()
  if (mob) return // phones: one-shots only, nothing continuous
  if (eng && ctx) {
    if (ctx.state === 'running') eng.update(ctx.currentTime, dt, d)
  } else files?.update(d)

  // the bell lands where the light bar finishes its pass
  if (prevSweep < SPARKLE_BELL_AT && fx.sweep >= SPARKLE_BELL_AT && sceneState.tTarget > sceneState.t - 0.05) {
    if (eng && !state.hidden) eng.sparkleBell()
    else if (files) play('shineSparkle')
  }
  prevSweep = fx.sweep
}

// ── scroll cues ─────────────────────────────────────────────────────────────
let lastT = 0
const lastFired = new Map<string, number>()
function cooled(key: string, ms: number) {
  const now = performance.now()
  if (now - (lastFired.get(key) ?? 0) < ms) return false
  lastFired.set(key, now)
  return true
}
let lastChapter = 0
function cues(t: number) {
  if (mob) {
    // phones: one sound per chapter, when scrolling down into it
    const ch = Math.round(t)
    if (ch > lastChapter) {
      const name = MOBILE_CHAPTER_SOUNDS[ch]
      if (name && cooled('ch' + ch, 1500)) play(name)
    }
    lastChapter = ch
    lastT = t
    return
  }
  if (t > lastT) {
    for (const [name, def] of Object.entries(SOUND_DEFS) as [SoundName, { cue?: number }][]) {
      if (def.cue !== undefined && lastT < def.cue && t >= def.cue && cooled(name, 1500)) play(name)
    }
  }
  if (!sceneState.reducedMotion && speed > 0.12) {
    for (const w of WHOOSH_AT) {
      if ((lastT < w && t >= w) || (lastT > w && t <= w)) {
        if (cooled('whoosh', 600)) play('whoosh', { speed, volume: 0.4 + 0.6 * speed })
      }
    }
  }
  lastT = t
}

// ── wiring ──────────────────────────────────────────────────────────────────
let wired = false
export function initSound() {
  if (wired) return
  wired = true

  // OFF by default. A visitor who turned it on before gets it back on their
  // first tap / click / key (browsers only allow audio after a gesture).
  if (readPref() === 'on') {
    state.enabled = true
    const events = ['pointerdown', 'touchend', 'keydown'] as const
    const onGesture = (e: Event) => {
      events.forEach((n) => window.removeEventListener(n, onGesture, true))
      // the toggle itself handles its own click
      if ((e.target as Element | null)?.closest?.('[data-sound-toggle]')) return
      if (!state.enabled) return
      unlock()
      start(true)
    }
    events.forEach((n) => window.addEventListener(n, onGesture, true))
  }

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      velocity = self.getVelocity()
      if (state.enabled && state.loaded) cues(sceneState.tTarget)
      else {
        lastT = sceneState.tTarget
        lastChapter = Math.round(lastT)
      }
    },
  })
  gsap.ticker.add(tick)

  let wasPaused = sceneState.paused
  subscribeScene(() => {
    maybeReveal()
    maybeArrival()
    if (sceneState.paused !== wasPaused) {
      wasPaused = sceneState.paused
      sync(0.5)
    }
  })

  document.addEventListener('visibilitychange', () => {
    state.hidden = document.hidden
    sync(document.hidden ? 0.2 : 0.6)
  })

  // UI: rev on "Book Now", soft tick on other buttons/links, click on CTAs
  let lastHover = 0
  document.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return
    const el = (e.target as HTMLElement).closest('a, button, [data-sfx]')
    const from = (e as PointerEvent).relatedTarget as Node | null
    if (!el || (from && el.contains(from))) return
    if (el.getAttribute('data-sfx') === 'rev') {
      if (cooled('rev', 1200)) play('engineRev')
      return
    }
    const now = performance.now()
    if (now - lastHover < 70) return
    lastHover = now
    play('uiClick', { volume: 0.35 })
  })
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest('.btn, [data-sfx="click"]')
    if (el && !el.hasAttribute('data-sfx-skip')) play('uiClick')
  })
}

if (import.meta.env.DEV) {
  ;(window as unknown as { __sound: unknown }).__sound = {
    state,
    get ctx() {
      return ctx
    },
    get engine() {
      return eng?.engine
    },
    get speed() {
      return speed
    },
    drive,
  }
}
