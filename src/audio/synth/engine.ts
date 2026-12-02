import { ENGINE } from '../sounds.config'
import { clamp, filter, gain, noiseSrc, osc, panner, perc, rand, softClip, startNoise, type Ctx } from './core'

/**
 * Procedural V8.
 *
 *  oscillator stack at the firing frequency (+ sub/half-order and harmonics)
 *   → amplitude "pulse" modulated at the firing rate (combustion pulses)
 *   + lowpassed noise through the same pulse (exhaust puffs)
 *   → drive gain → WaveShaper growl → lowpass (opens with rpm) → highpass
 *   + bandpassed intake noise (louder under load)
 *   → level → stereo pan → out
 *
 * All motion goes through update(t, dt, input), which works the same live
 * (called every frame) and offline (stepped at 100 Hz to render the files).
 */

const LAYERS: [OscillatorType, number, number][] = [
  // type, multiple of the firing frequency, gain
  ['sawtooth', 1, 0.42],
  ['square', 0.5, 0.2], // half-order: the lopey V8 burble
  ['sawtooth', 2, 0.14],
  ['triangle', 3, 0.07],
  ['sine', 0.5, 0.32], // body / sub
]

export type EngineInput = {
  /** target rpm (the engine lerps toward it) */
  rpm: number
  /** 0..1 */
  level: number
  /** -1..1 */
  pan: number
  /** 0..1 muffles the engine (heard from inside the cabin) */
  muffle: number
}

export class Engine {
  rpm = ENGINE.idleRpm
  private ctx: Ctx
  private oscs: { node: OscillatorNode; mult: number }[] = []
  private mod: OscillatorNode
  private exhaustLp: BiquadFilterNode
  private intakeBp: BiquadFilterNode
  private intakeGain: GainNode
  private drive: GainNode
  private lp: BiquadFilterNode
  private out: GainNode
  private pan: StereoPannerNode
  private noises: AudioBufferSourceNode[] = []
  private startT = -1
  private blipT = -1
  private started = false

  constructor(ctx: Ctx, dest: AudioNode) {
    this.ctx = ctx
    const pulse = gain(ctx, 0.62)
    this.mod = osc(ctx, 'sine', 50)
    this.mod.connect(gain(ctx, 0.38)).connect(pulse.gain)

    for (const [type, mult, g] of LAYERS) {
      const o = osc(ctx, type, 50)
      o.connect(gain(ctx, g)).connect(pulse)
      this.oscs.push({ node: o, mult })
    }

    const exhaust = noiseSrc(ctx)
    this.exhaustLp = filter(ctx, 'lowpass', 220, 0.9)
    exhaust.connect(this.exhaustLp).connect(gain(ctx, 0.55)).connect(pulse)

    this.drive = gain(ctx, 1.2)
    const shaper = ctx.createWaveShaper()
    shaper.curve = softClip(2.2)
    shaper.oversample = '2x'
    this.lp = filter(ctx, 'lowpass', 700, 0.7)
    const hp = filter(ctx, 'highpass', 28)
    this.out = gain(ctx, 0)
    this.pan = panner(ctx)
    pulse.connect(this.drive).connect(shaper).connect(this.lp).connect(hp).connect(this.out)

    const intake = noiseSrc(ctx)
    this.intakeBp = filter(ctx, 'bandpass', 600, 1.3)
    this.intakeGain = gain(ctx, 0.02)
    intake.connect(this.intakeBp).connect(this.intakeGain).connect(this.out)

    this.out.connect(this.pan).connect(dest)
    this.noises = [exhaust, intake]
  }

  start(t: number) {
    if (this.started) return
    this.started = true
    for (const o of this.oscs) o.node.start(t)
    this.mod.start(t)
    for (const n of this.noises) startNoise(n, t)
  }

  /** Starter motor cranking → ignition catch → flare → settle to idle. */
  startup(t: number) {
    const ctx = this.ctx
    this.startT = t
    this.rpm = 0
    const crank = ENGINE.crankTime
    // starter whine with the compression "chug"
    const whine = osc(ctx, 'sawtooth', 150)
    whine.frequency.setValueAtTime(150, t)
    whine.frequency.linearRampToValueAtTime(230, t + crank)
    const g = gain(ctx, 0)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.16, t + 0.05)
    g.gain.setValueAtTime(0.16, t + crank - 0.06)
    g.gain.linearRampToValueAtTime(0, t + crank)
    const chug = osc(ctx, 'square', 9.5)
    chug.connect(gain(ctx, 0.08)).connect(g.gain)
    whine.connect(filter(ctx, 'bandpass', 1100, 1.6)).connect(g).connect(this.pan)
    whine.start(t)
    chug.start(t)
    whine.stop(t + crank + 0.05)
    chug.stop(t + crank + 0.05)
    // ignition catch
    const n = noiseSrc(ctx)
    const ng = gain(ctx, 0)
    perc(ng.gain, t + crank, 0.45, 0.004, 0.25)
    n.connect(filter(ctx, 'lowpass', 900)).connect(ng).connect(this.pan)
    startNoise(n, t + crank, 0.4)
  }

  /** Quick throttle blip (hover on "Book Now", finale rev). */
  blip(t: number) {
    this.blipT = t
  }

  private goal(t: number, target: number) {
    let goal = target
    let boost = 0
    let cranking = false
    if (this.startT >= 0 && t >= this.startT) {
      const e = t - this.startT
      const crank = ENGINE.crankTime
      if (e < crank) {
        goal = 190 + 70 * Math.sin(e * 2 * Math.PI * 9.5)
        boost = 0.5
        cranking = true
      } else if (e < crank + 3) {
        const k = e - crank
        goal = Math.max(goal, ENGINE.idleRpm + 1150 * Math.exp(-k * 2.4))
        boost = 1 - k / 3
      } else this.startT = -1
    }
    if (this.blipT >= 0 && t >= this.blipT) {
      const e = t - this.blipT
      if (e < 0.14) goal = Math.max(goal, ENGINE.blipRpm)
      else if (e < 2) goal = Math.max(goal, ENGINE.idleRpm + (ENGINE.blipRpm - ENGINE.idleRpm) * Math.exp(-(e - 0.14) * 3))
      else this.blipT = -1
      if (this.blipT >= 0) boost = Math.max(boost, 0.9 * (1 - e / 2))
    }
    return { goal, boost, cranking }
  }

  update(t: number, dt: number, input: EngineInput) {
    const { goal, boost, cranking } = this.goal(t, input.rpm)
    const fast = this.startT >= 0 || this.blipT >= 0
    const rate = goal > this.rpm ? (fast ? 16 : ENGINE.riseRate) : fast ? 3.5 : ENGINE.fallRate
    this.rpm = cranking ? goal : this.rpm + (goal - this.rpm) * (1 - Math.exp(-dt * rate))

    const load = clamp((goal - this.rpm) / 1200)
    const norm = clamp((this.rpm - ENGINE.idleRpm) / (ENGINE.maxRpm - ENGINE.idleRpm))
    const jitter = Math.pow(2, (rand(-1, 1) * ENGINE.jitterCents) / 1200)
    const f = (this.rpm / 60) * (ENGINE.cylinders / 2) * jitter
    const tc = 0.03

    for (const o of this.oscs) o.node.frequency.setTargetAtTime(f * o.mult, t, tc)
    this.mod.frequency.setTargetAtTime(f, t, tc)
    this.exhaustLp.frequency.setTargetAtTime(150 + f * 3, t, tc)
    this.intakeBp.frequency.setTargetAtTime(500 + this.rpm * 0.32, t, 0.05)
    this.intakeGain.gain.setTargetAtTime(0.02 + 0.1 * load + 0.05 * norm, t, 0.05)
    this.drive.gain.setTargetAtTime(1 + 1.6 * load + 0.8 * norm, t, 0.05)
    this.lp.frequency.setTargetAtTime((420 + this.rpm * 0.55) * (1 - 0.6 * clamp(input.muffle)), t, 0.05)

    const level = Math.max(input.level, boost) * (1 + rand(-0.04, 0.04))
    this.out.gain.setTargetAtTime(level * 0.5, t, 0.06)
    this.pan.pan.setTargetAtTime(clamp(input.pan, -1, 1), t, 0.08)
  }
}
