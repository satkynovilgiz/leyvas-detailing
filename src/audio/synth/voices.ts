// Every non-engine sound on the site, synthesized.
// One-shots:   (ctx, out, t, opts) => duration in seconds
// Continuous:  classes with start(t) and update(t, dt, params)

import { INTRO } from '../../scene/timeline'
import { clamp, filter, fm, gain, noiseSrc, osc, panner, perc, rand, startNoise, type Ctx } from './core'

export type ShotOpts = { speed?: number; pitch?: number; duration?: number }
export type Shot = (ctx: Ctx, out: AudioNode, t: number, o?: ShotOpts) => number

// ── one-shots ────────────────────────────────────────────────────────────────

/** Tiny soft tick for buttons. */
export const uiClick: Shot = (ctx, out, t, o = {}) => {
  const p = o.pitch ?? 1
  const s = osc(ctx, 'sine', 2300 * p)
  s.frequency.exponentialRampToValueAtTime(1400 * p, t + 0.03)
  const g = gain(ctx, 0)
  perc(g.gain, t, 0.45, 0.002, 0.035)
  s.connect(g).connect(out)
  s.start(t)
  s.stop(t + 0.07)
  const n = noiseSrc(ctx)
  const ng = gain(ctx, 0)
  perc(ng.gain, t, 0.2, 0.001, 0.012)
  n.connect(filter(ctx, 'highpass', 5000)).connect(ng).connect(out)
  startNoise(n, t, 0.04)
  return 0.08
}

/** Soft electric "click-hum" as the headlights come on. */
export const headlightsOn: Shot = (ctx, out, t) => {
  // relay click
  const n = noiseSrc(ctx)
  const ng = gain(ctx, 0)
  perc(ng.gain, t, 0.9, 0.001, 0.018)
  n.connect(filter(ctx, 'bandpass', 3200, 2)).connect(ng).connect(out)
  startNoise(n, t, 0.05)
  const c = osc(ctx, 'sine', 1900)
  const cg = gain(ctx, 0)
  perc(cg.gain, t, 0.35, 0.001, 0.02)
  c.connect(cg).connect(out)
  c.start(t)
  c.stop(t + 0.05)
  // hum: rises in, then fades
  const h = gain(ctx, 0)
  h.gain.setValueAtTime(0, t + 0.01)
  h.gain.linearRampToValueAtTime(0.75, t + 0.16)
  h.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
  const bp = filter(ctx, 'bandpass', 1100, 5)
  for (const [f, g] of [
    [110, 0.6],
    [220, 0.35],
    [330, 0.2],
  ] as const) {
    const o = osc(ctx, 'sawtooth', f * 0.94)
    o.frequency.linearRampToValueAtTime(f, t + 0.25)
    o.connect(gain(ctx, g)).connect(bp)
    o.start(t)
    o.stop(t + 1.35)
  }
  // faint high "charge" whine
  const w = osc(ctx, 'sine', 6200)
  w.frequency.exponentialRampToValueAtTime(8400, t + 0.6)
  const wg = gain(ctx, 0)
  perc(wg.gain, t + 0.05, 0.05, 0.2, 0.9)
  w.connect(wg).connect(out)
  w.start(t)
  w.stop(t + 1.3)
  bp.connect(h).connect(out)
  return 1.4
}

/** Muffled door close: pitched-down sine thud + short noise burst + latch. */
export const doorClose: Shot = (ctx, out, t) => {
  const s = osc(ctx, 'sine', 95)
  s.frequency.setValueAtTime(95, t)
  s.frequency.exponentialRampToValueAtTime(42, t + 0.25)
  const g = gain(ctx, 0)
  perc(g.gain, t, 0.95, 0.004, 0.38)
  s.connect(g).connect(out)
  s.start(t)
  s.stop(t + 0.5)
  const n = noiseSrc(ctx)
  const ng = gain(ctx, 0)
  perc(ng.gain, t, 0.55, 0.002, 0.07)
  n.connect(filter(ctx, 'lowpass', 650)).connect(ng).connect(out)
  startNoise(n, t, 0.15)
  // latch
  const l = noiseSrc(ctx)
  const lg = gain(ctx, 0)
  perc(lg.gain, t + 0.035, 0.12, 0.001, 0.02)
  l.connect(filter(ctx, 'bandpass', 2400, 3)).connect(lg).connect(out)
  startNoise(l, t + 0.03, 0.06)
  return 0.6
}

/** Sub boom for the logo reveal (big reverb send in the config). */
export const bassHit: Shot = (ctx, out, t) => {
  const s = osc(ctx, 'sine', 58)
  s.frequency.setValueAtTime(58, t)
  s.frequency.exponentialRampToValueAtTime(31, t + 1.4)
  const g = gain(ctx, 0)
  perc(g.gain, t, 1, 0.006, 2.2)
  s.connect(g).connect(out)
  s.start(t)
  s.stop(t + 2.4)
  // upper body for small speakers
  const b = osc(ctx, 'triangle', 116)
  b.frequency.exponentialRampToValueAtTime(64, t + 0.5)
  const bg = gain(ctx, 0)
  perc(bg.gain, t, 0.35, 0.004, 0.6)
  b.connect(bg).connect(out)
  b.start(t)
  b.stop(t + 0.8)
  // punch
  const n = noiseSrc(ctx)
  const ng = gain(ctx, 0)
  perc(ng.gain, t, 0.5, 0.002, 0.09)
  n.connect(filter(ctx, 'lowpass', 220)).connect(ng).connect(out)
  startNoise(n, t, 0.2)
  return 2.5
}

/** Classic two-beep lock chirp. */
export const lockChirp: Shot = (ctx, out, t) => {
  for (const at of [0, 0.17]) {
    const s = osc(ctx, 'square', 2900)
    s.frequency.setValueAtTime(2900, t + at)
    s.frequency.exponentialRampToValueAtTime(2450, t + at + 0.075)
    const g = gain(ctx, 0)
    g.gain.setValueAtTime(0, t + at)
    g.gain.linearRampToValueAtTime(0.6, t + at + 0.004)
    g.gain.setValueAtTime(0.6, t + at + 0.065)
    g.gain.linearRampToValueAtTime(0, t + at + 0.08)
    s.connect(filter(ctx, 'bandpass', 2700, 2.5)).connect(g).connect(out)
    s.start(t + at)
    s.stop(t + at + 0.1)
  }
  return 0.45
}

/** Metallic FM "ting" for the rim glint. */
export const wheelGlint: Shot = (ctx, out, t) => {
  fm(ctx, out, t, { carrier: 2637, ratio: 1.414, index: 1400, indexDecay: 0.35, peak: 0.7, attack: 0.002, decay: 1.4 })
  fm(ctx, out, t + 0.004, { carrier: 5274 * 1.007, ratio: 2.76, index: 900, indexDecay: 0.2, peak: 0.22, attack: 0.002, decay: 0.8 })
  return 1.5
}

/** Bell chime that ends the shine sweep. */
export const sparkleBell: Shot = (ctx, out, t) => {
  fm(ctx, out, t, { carrier: 1568, ratio: 3.5, index: 700, indexDecay: 1.2, peak: 0.3, attack: 0.003, decay: 2.2 })
  fm(ctx, out, t + 0.002, { carrier: 2093, ratio: 3.5, index: 500, indexDecay: 0.9, peak: 0.16, attack: 0.003, decay: 1.8 })
  fm(ctx, out, t + 0.004, { carrier: 3136, ratio: 1.41, index: 300, indexDecay: 0.5, peak: 0.07, attack: 0.002, decay: 1.2 })
  return 2.3
}

/** Filtered noise with a fast cutoff sweep, panned across: camera moves. */
export const whoosh: Shot = (ctx, out, t, o = {}) => {
  const sp = clamp(o.speed ?? 0.6)
  const d = 0.75 - 0.25 * sp
  const n = noiseSrc(ctx)
  const bp = filter(ctx, 'bandpass', 300, 0.9)
  bp.frequency.setValueAtTime(260, t)
  bp.frequency.exponentialRampToValueAtTime(2400 + 2200 * sp, t + d * 0.55)
  bp.frequency.exponentialRampToValueAtTime(500, t + d)
  const g = gain(ctx, 0)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(1.3, t + d * 0.5)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  const p = panner(ctx, -0.6)
  p.pan.linearRampToValueAtTime(0.6, t + d)
  n.connect(bp).connect(g).connect(p).connect(out)
  startNoise(n, t, d + 0.05)
  return d
}

/**
 * The car driving in: engine with a doppler pitch drop + lowpassed tire roll,
 * panning from the left (where it enters the frame) to the centre.
 */
export const driveIn: Shot = (ctx, out, t, o = {}) => {
  const dur = o.duration ?? INTRO.driveDuration
  const end = t + dur
  const p = panner(ctx, -0.9)
  p.pan.setValueAtTime(-0.9, t)
  p.pan.linearRampToValueAtTime(0, end)
  p.connect(out)

  // engine layer: decelerating, pitch dropping (doppler + lift-off)
  const eng = gain(ctx, 0)
  eng.gain.setValueAtTime(0.0001, t)
  eng.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.35)
  eng.gain.setValueAtTime(0.5, t + dur * 0.55)
  eng.gain.exponentialRampToValueAtTime(0.12, end + 0.3)
  const f0 = (2400 / 60) * 4 * 1.08
  const f1 = (900 / 60) * 4
  const lp = filter(ctx, 'lowpass', 1400, 0.8)
  lp.frequency.setValueAtTime(1500, t)
  lp.frequency.exponentialRampToValueAtTime(700, end)
  for (const [type, mult, g] of [
    ['sawtooth', 1, 0.4],
    ['square', 0.5, 0.25],
    ['sine', 0.5, 0.3],
  ] as const) {
    const s = osc(ctx, type, f0 * mult)
    s.frequency.setValueAtTime(f0 * mult, t)
    s.frequency.exponentialRampToValueAtTime(f1 * mult, end)
    s.connect(gain(ctx, g)).connect(lp)
    s.start(t)
    s.stop(end + 0.4)
  }
  lp.connect(eng).connect(p)

  // tire roll: lowpassed noise that follows the speed, with a little road texture
  const n = noiseSrc(ctx)
  const tlp = filter(ctx, 'lowpass', 520, 0.6)
  tlp.frequency.setValueAtTime(650, t)
  tlp.frequency.exponentialRampToValueAtTime(160, end)
  const tg = gain(ctx, 0)
  tg.gain.setValueAtTime(0.0001, t)
  tg.gain.exponentialRampToValueAtTime(0.55, t + dur * 0.3)
  tg.gain.setValueAtTime(0.55, t + dur * 0.5)
  tg.gain.exponentialRampToValueAtTime(0.0001, end + 0.15)
  const texture = osc(ctx, 'sine', 13)
  texture.frequency.setValueAtTime(13, t)
  texture.frequency.exponentialRampToValueAtTime(2, end)
  const tex = gain(ctx, 0.25)
  texture.connect(gain(ctx, 0.2)).connect(tex.gain)
  n.connect(tlp).connect(tex).connect(tg).connect(p)
  startNoise(n, t, dur + 0.3)
  texture.start(t)
  texture.stop(end + 0.3)
  return dur + 0.4
}

// ── continuous voices ────────────────────────────────────────────────────────

/** Pressure washer: high-passed white noise with fast amplitude flutter. */
export class PressureWash {
  private out: GainNode
  private hp: BiquadFilterNode
  private flutter: OscillatorNode
  private srcs: AudioScheduledSourceNode[]
  private n: AudioBufferSourceNode
  constructor(ctx: Ctx, dest: AudioNode) {
    this.n = noiseSrc(ctx)
    this.hp = filter(ctx, 'highpass', 1600, 0.7)
    const presence = filter(ctx, 'peaking', 4500, 1, 6)
    const amp = gain(ctx, 0.62)
    this.flutter = osc(ctx, 'triangle', 22)
    this.flutter.connect(gain(ctx, 0.38)).connect(amp.gain)
    const wobble = osc(ctx, 'sine', 6.3)
    wobble.connect(gain(ctx, 0.1)).connect(amp.gain)
    this.out = gain(ctx, 0)
    this.n.connect(this.hp).connect(presence).connect(amp).connect(this.out).connect(dest)
    this.srcs = [this.flutter, wobble]
  }
  start(t: number) {
    startNoise(this.n, t)
    for (const s of this.srcs) s.start(t)
  }
  update(t: number, _dt: number, p: { level: number; speed: number }) {
    this.out.gain.setTargetAtTime(clamp(p.level) * (0.45 + 0.55 * clamp(p.speed)) * 0.6, t, 0.12)
    this.hp.frequency.setTargetAtTime(1300 + 1800 * clamp(p.speed), t, 0.15)
    this.flutter.frequency.setTargetAtTime(18 + 12 * clamp(p.speed) + rand(-2, 2), t, 0.1)
  }
}

/** Foam & drips: random sine "plips" over a bed of filtered bubbles. */
export class Foam {
  private ctx: Ctx
  private bubbles: GainNode
  private plips: GainNode
  private n: AudioBufferSourceNode
  private lfo: OscillatorNode
  constructor(ctx: Ctx, dest: AudioNode) {
    this.ctx = ctx
    this.n = noiseSrc(ctx)
    const bp = filter(ctx, 'bandpass', 1700, 5)
    this.lfo = osc(ctx, 'sine', 0.6)
    this.lfo.connect(gain(ctx, 500)).connect(bp.frequency)
    this.bubbles = gain(ctx, 0)
    this.n.connect(bp).connect(this.bubbles).connect(dest)
    this.plips = gain(ctx, 1)
    this.plips.connect(dest)
  }
  start(t: number) {
    startNoise(this.n, t)
    this.lfo.start(t)
  }
  private plip(t: number) {
    const ctx = this.ctx
    const f0 = rand(450, 1500)
    const s = osc(ctx, 'sine', f0)
    s.frequency.setValueAtTime(f0, t)
    s.frequency.exponentialRampToValueAtTime(f0 * rand(1.6, 2.4), t + rand(0.03, 0.07))
    const g = gain(ctx, 0)
    const d = rand(0.05, 0.12)
    perc(g.gain, t, rand(0.06, 0.22), 0.002, d)
    s.connect(g).connect(panner(ctx, rand(-0.6, 0.6))).connect(this.plips)
    s.start(t)
    s.stop(t + d + 0.03)
  }
  update(t: number, dt: number, p: { level: number }) {
    const level = clamp(p.level)
    this.bubbles.gain.setTargetAtTime(level * 0.16, t, 0.2)
    // Poisson-ish spawning, ~16 plips/s at full level
    let expected = level * 16 * dt
    while (expected > 0) {
      if (Math.random() < Math.min(1, expected)) this.plip(t + Math.random() * dt + 0.01)
      expected -= 1
    }
  }
}

/** Orbital polisher: low motor hum + soft whir. */
export class Polisher {
  private out: GainNode
  private srcs: AudioScheduledSourceNode[] = []
  private n: AudioBufferSourceNode
  constructor(ctx: Ctx, dest: AudioNode) {
    this.out = gain(ctx, 0)
    const body = gain(ctx, 1)
    const wob = osc(ctx, 'sine', 0.4)
    const wobAmt = gain(ctx, 1.5)
    wob.connect(wobAmt)
    const humLp = filter(ctx, 'lowpass', 520, 0.9)
    for (const [f, g] of [
      [98, 0.45],
      [197, 0.22],
    ] as const) {
      const o = osc(ctx, 'sawtooth', f)
      wobAmt.connect(o.frequency)
      o.connect(gain(ctx, g)).connect(humLp)
      this.srcs.push(o)
    }
    humLp.connect(body)
    this.n = noiseSrc(ctx)
    const bp = filter(ctx, 'bandpass', 1300, 4)
    const sweep = osc(ctx, 'sine', 3.1)
    sweep.connect(gain(ctx, 260)).connect(bp.frequency)
    const whir = gain(ctx, 0.3)
    const trem = osc(ctx, 'sine', 6.2)
    trem.connect(gain(ctx, 0.12)).connect(whir.gain)
    this.n.connect(bp).connect(whir).connect(body)
    body.connect(this.out).connect(dest)
    this.srcs.push(wob, sweep, trem)
  }
  start(t: number) {
    startNoise(this.n, t)
    for (const s of this.srcs) s.start(t)
  }
  update(t: number, _dt: number, p: { level: number }) {
    this.out.gain.setTargetAtTime(clamp(p.level) * 0.55, t, 0.25)
  }
}

/**
 * Shine: FM shimmer + a rising filtered-noise sweep that tracks the light bar
 * (sweep 0..1). The bell at the end is sparkleBell().
 */
export class Shimmer {
  private shimmer: GainNode
  private air: GainNode
  private bp: BiquadFilterNode
  private srcs: AudioScheduledSourceNode[] = []
  private n: AudioBufferSourceNode
  constructor(ctx: Ctx, dest: AudioNode) {
    this.shimmer = gain(ctx, 0)
    for (const f of [2637, 3520, 4186, 5274]) {
      const car = osc(ctx, 'sine', f)
      const mod = osc(ctx, 'sine', f * 1.5 + rand(-3, 3))
      mod.connect(gain(ctx, f * 0.35)).connect(car.frequency)
      const g = gain(ctx, 0.5)
      const trem = osc(ctx, 'sine', rand(3, 7))
      trem.connect(gain(ctx, 0.5)).connect(g.gain)
      car.connect(g).connect(panner(ctx, rand(-0.7, 0.7))).connect(this.shimmer)
      this.srcs.push(car, mod, trem)
    }
    this.n = noiseSrc(ctx)
    this.bp = filter(ctx, 'bandpass', 400, 1.8)
    this.air = gain(ctx, 0)
    this.n.connect(this.bp).connect(this.air)
    this.shimmer.connect(dest)
    this.air.connect(dest)
  }
  start(t: number) {
    startNoise(this.n, t)
    for (const s of this.srcs) s.start(t)
  }
  stop(t: number) {
    this.n.stop(t)
    for (const s of this.srcs) s.stop(t)
  }
  update(t: number, _dt: number, p: { level: number; sweep: number }) {
    const level = clamp(p.level)
    const sweep = clamp(p.sweep)
    this.shimmer.gain.setTargetAtTime(level * 0.06 * (0.3 + 0.7 * sweep), t, 0.1)
    this.bp.frequency.setTargetAtTime(400 + sweep * sweep * 9000, t, 0.06)
    this.air.gain.setTargetAtTime(level * (0.06 + 0.14 * sweep), t, 0.08)
  }
}

/** Full shine one-shot (shimmer + rising sweep + bell), for the test page and files. */
export const shineSparkle: Shot = (ctx, out, t) => {
  const sh = new Shimmer(ctx, out)
  sh.start(t)
  const len = 2.1
  for (let k = 0; k <= len; k += 0.02) {
    const x = k / len
    sh.update(t + k, 0.02, { level: Math.sin(Math.min(1, x * 1.6) * Math.PI * 0.5), sweep: x })
  }
  sh.update(t + len + 0.02, 0.02, { level: 0, sweep: 1 })
  sh.stop(t + len + 1.2)
  sparkleBell(ctx, out, t + len - 0.05)
  return len + 2.3
}

/** Dark night-drive pad: detuned saws in D minor under a slow filter + sub + wind. */
export class Ambient {
  private out: GainNode
  private srcs: AudioScheduledSourceNode[] = []
  private n: AudioBufferSourceNode
  constructor(ctx: Ctx, dest: AudioNode) {
    const lp = filter(ctx, 'lowpass', 420, 1.1)
    const lfo = osc(ctx, 'sine', 0.045)
    lfo.connect(gain(ctx, 170)).connect(lp.frequency)
    this.srcs.push(lfo)
    for (const [f, g] of [
      [73.42, 0.16], // D2
      [110.0, 0.12], // A2
      [174.61, 0.08], // F3
      [261.63, 0.05], // C4
      [329.63, 0.03], // E4
    ] as const) {
      for (const cents of [-7, 7]) {
        const o = osc(ctx, 'sawtooth', f * Math.pow(2, cents / 1200))
        o.connect(gain(ctx, g)).connect(lp)
        this.srcs.push(o)
      }
    }
    const sub = osc(ctx, 'sine', 36.71)
    const subG = gain(ctx, 0.22)
    sub.connect(subG)
    this.srcs.push(sub)
    this.n = noiseSrc(ctx)
    const wind = gain(ctx, 0.035)
    const windLfo = osc(ctx, 'sine', 0.07)
    windLfo.connect(gain(ctx, 0.025)).connect(wind.gain)
    this.srcs.push(windLfo)
    this.n.connect(filter(ctx, 'bandpass', 500, 0.6)).connect(wind)
    this.out = gain(ctx, 0)
    lp.connect(this.out)
    subG.connect(this.out)
    wind.connect(this.out)
    this.out.connect(dest)
  }
  start(t: number) {
    startNoise(this.n, t)
    for (const s of this.srcs) s.start(t)
  }
  update(t: number, _dt: number, p: { level: number }) {
    this.out.gain.setTargetAtTime(clamp(p.level) * 0.5, t, 0.6)
  }
}

export const SHOTS = {
  uiClick,
  headlightsOn,
  doorClose,
  bassHit,
  lockChirp,
  wheelGlint,
  whoosh,
  driveIn,
  shineSparkle,
}
