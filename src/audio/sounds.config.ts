/**
 * ONE place for every sound level and tuning value.
 * Every sound is synthesized in code (src/audio/synth). The .webm/.mp3 files in
 * /public/audio are offline renders of the same code, used only as a fallback
 * when Web Audio is unavailable. Re-export them from /sound-test after tweaks.
 */

// v3: sound is OFF by default again (toggle in the nav), so earlier saved choices are reset
export const STORAGE_KEY = 'leyvas-sound-v3'

export type Bus = 'engine' | 'sfx' | 'ui' | 'ambient'

/** Bus levels. Engine is the loudest element, ambient the quietest. */
export const MIX: Record<Bus | 'master' | 'reverb', number> = {
  master: 0.9,
  engine: 1.0,
  sfx: 0.62,
  ui: 0.3,
  ambient: 0.09,
  /** convolution reverb return ("big studio") */
  reverb: 0.5,
}

export const FADE = {
  /** master fade on enable/disable, seconds */
  master: 0.8,
  /** ambient ducking under other sounds */
  duckDepth: 0.3,
  duckAttack: 0.25,
  duckRelease: 0.8,
}

/** Generated impulse response for the studio reverb. */
export const REVERB = { seconds: 3.4, decay: 2.8, preDelay: 0.02, damping: 0.6 }

/** Master dynamics: glue compressor → limiter → soft clipper. */
export const DYNAMICS = {
  compressor: { threshold: -20, knee: 10, ratio: 3, attack: 0.01, release: 0.25 },
  limiter: { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.08 },
  /** tanh drive of the final safety clipper (output never exceeds ±1) */
  clipDrive: 1.25,
}

export const ENGINE = {
  /** V8: 4 firing pulses per crank revolution */
  cylinders: 8,
  idleRpm: 850,
  maxRpm: 6200,
  /** scroll speed (px/s) that maps to max revs */
  redlineVelocity: 2600,
  /** lerp speeds (1/s): revving up vs settling back to idle */
  riseRate: 3.4,
  fallRate: 1.3,
  /** "Book Now" hover blip */
  blipRpm: 4200,
  /** random pitch wobble per update, cents */
  jitterCents: 8,
  /** starter cranking time before the engine catches, seconds */
  crankTime: 0.8,
  /** engine level by chapter t (0 hero, 1 wash, 2 wheels, 3 shine, 4 polish, 5 interior,
   *  6 packages, 7 work, 8 booking) */
  levelByChapter: [
    [0, 1],
    [0.6, 0.5],
    [1.2, 0.28],
    [4.4, 0.32],
    [5, 0.5],
    [5.4, 0.4],
    [6, 0.9],
    [7, 0.45],
    [8, 0.75],
  ] as [number, number][],
}

type Def = {
  /** file name (without extension) of the fallback render */
  file: string
  /** level inside its bus */
  volume: number
  bus: Bus
  /** reverb send 0..1 */
  reverb: number
  loop?: boolean
  /** ducks the ambient bed while it plays */
  duck?: boolean
  /** one-shot cue: fires when scrolling down past this chapter time */
  cue?: number
}

export const SOUNDS = {
  // ── engine (procedural, real time) ────────────────────────────────────────
  engineIdle: { file: 'engine_idle', volume: 0.85, bus: 'engine', reverb: 0.18, loop: true },
  engineStart: { file: 'engine_start', volume: 0.85, bus: 'engine', reverb: 0.22, duck: true },
  engineRev: { file: 'engine_rev', volume: 0.85, bus: 'engine', reverb: 0.22, duck: true, cue: 5.85 },
  driveIn: { file: 'drive_in', volume: 0.8, bus: 'engine', reverb: 0.3, duck: true },
  // ── scene ─────────────────────────────────────────────────────────────────
  headlightsOn: { file: 'headlights_on', volume: 0.5, bus: 'sfx', reverb: 0.2 },
  pressureWash: { file: 'pressure_wash', volume: 0.55, bus: 'sfx', reverb: 0.15, loop: true },
  foamDrips: { file: 'foam_drips', volume: 0.6, bus: 'sfx', reverb: 0.3, loop: true },
  polisher: { file: 'polisher', volume: 0.5, bus: 'sfx', reverb: 0.15, loop: true },
  shineSparkle: { file: 'shine_sparkle', volume: 0.65, bus: 'sfx', reverb: 0.55, duck: true },
  wheelGlint: { file: 'wheel_glint', volume: 0.55, bus: 'sfx', reverb: 0.5, cue: 1.9, duck: true },
  whoosh: { file: 'whoosh', volume: 0.42, bus: 'sfx', reverb: 0.25 },
  doorClose: { file: 'door_close', volume: 0.85, bus: 'sfx', reverb: 0.35, cue: 4.9, duck: true },
  bassHit: { file: 'bass_hit', volume: 0.9, bus: 'sfx', reverb: 0.65, duck: true, cue: 7.75 },
  lockChirp: { file: 'lock_chirp', volume: 0.55, bus: 'sfx', reverb: 0.3, duck: true },
  // ── ui + bed ──────────────────────────────────────────────────────────────
  uiClick: { file: 'ui_click', volume: 0.7, bus: 'ui', reverb: 0.05 },
  ambient: { file: 'ambient', volume: 1, bus: 'ambient', reverb: 0.4, loop: true },
} satisfies Record<string, Def>

export type SoundName = keyof typeof SOUNDS
export const SOUND_DEFS = SOUNDS as Record<SoundName, Def>

/**
 * Phones (file sounds only, no live engine): one-shot played when scrolling down
 * into each chapter (t rounded). Index = chapter.
 */
export const MOBILE_CHAPTER_SOUNDS: (SoundName | null)[] = [
  null, // 0 hero
  'pressureWash', // 1 the wash
  'wheelGlint', // 2 the wheels
  'shineSparkle', // 3 the shine
  'polisher', // 4 the polish
  'doorClose', // 5 the interior
  'engineRev', // 6 packages
  null, // 7 the work
  'bassHit', // 8 booking
]

/** Panel-wipe whooshes: chapter times crossed while scrolling (either way). */
export const WHOOSH_AT = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5]

/** Wash / polish voices swell around these chapter times (center, half-width). */
export const VOICE_AT = { wash: [1, 0.55], polish: [4, 0.6], cabin: [5, 0.55] } as const

/** Drive-in voice length (seconds), used by the synth and the offline render. */
export const INTRO = {
  headlightsDelay: 0.15,
  driveDelay: 0.55,
  driveDuration: 3.2,
  startX: -16,
}

/** The sparkle bell rings when the light-bar sweep (0..1) passes this point. */
export const SPARKLE_BELL_AT = 0.97
