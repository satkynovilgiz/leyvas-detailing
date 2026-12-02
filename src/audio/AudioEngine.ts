import { DYNAMICS, ENGINE, FADE, MIX, REVERB, SOUND_DEFS, type Bus, type SoundName } from './sounds.config'
import { gain, impulseResponse, softClip, type Ctx } from './synth/core'
import { Engine } from './synth/engine'
import { Ambient, Foam, Polisher, PressureWash, SHOTS, Shimmer, sparkleBell, type ShotOpts } from './synth/voices'

/** Everything the continuous voices need each frame. */
export type Drive = {
  rpm: number
  engineLevel: number
  pan: number
  muffle: number
  wash: number
  washSpeed: number
  foam: number
  polish: number
  shimmer: number
  sweep: number
  ambient: number
}

export const SILENT: Drive = {
  rpm: ENGINE.idleRpm,
  engineLevel: 0,
  pan: 0,
  muffle: 0,
  wash: 0,
  washSpeed: 0,
  foam: 0,
  polish: 0,
  shimmer: 0,
  sweep: 0,
  ambient: 0,
}

/**
 * The whole mixer:
 *
 *   voice → channel (volume) ─┬→ bus (engine | sfx | ui | ambient→duck) ─┐
 *                             └→ reverb send → pre-delay → convolver ─────┤
 *                                                                         ▼
 *            master gain → compressor → limiter → tanh clipper → speakers
 */
export class AudioEngine {
  readonly ctx: Ctx
  readonly buses = {} as Record<Bus, GainNode>
  readonly master: GainNode
  readonly reverbReturn: GainNode
  private reverbIn: GainNode
  private duck: GainNode
  readonly engine: Engine
  private wash: PressureWash
  private foam: Foam
  private polisher: Polisher
  private shimmer: Shimmer
  private ambient: Ambient
  private started = false
  /** live context: disconnect finished one-shots */
  private live: boolean

  constructor(ctx: Ctx, opts: { unity?: boolean } = {}) {
    this.ctx = ctx
    this.live = typeof AudioContext !== 'undefined' && ctx instanceof AudioContext

    // master chain
    this.master = gain(ctx, 0)
    const comp = ctx.createDynamicsCompressor()
    const lim = ctx.createDynamicsCompressor()
    for (const [node, p] of [
      [comp, DYNAMICS.compressor],
      [lim, DYNAMICS.limiter],
    ] as const) {
      node.threshold.value = p.threshold
      node.knee.value = p.knee
      node.ratio.value = p.ratio
      node.attack.value = p.attack
      node.release.value = p.release
    }
    const clip = ctx.createWaveShaper()
    clip.curve = softClip(DYNAMICS.clipDrive)
    clip.oversample = '2x'
    this.master.connect(comp).connect(lim).connect(clip).connect(ctx.destination)

    // studio reverb (impulse response generated in code)
    this.reverbIn = gain(ctx, 1)
    const pre = ctx.createDelay(0.2)
    pre.delayTime.value = REVERB.preDelay
    const conv = ctx.createConvolver()
    conv.buffer = impulseResponse(ctx, REVERB)
    this.reverbReturn = gain(ctx, MIX.reverb)
    this.reverbIn.connect(pre).connect(conv).connect(this.reverbReturn).connect(this.master)

    for (const bus of ['engine', 'sfx', 'ui', 'ambient'] as Bus[]) {
      this.buses[bus] = gain(ctx, opts.unity ? 1 : MIX[bus])
      this.buses[bus].connect(this.master)
    }
    this.duck = gain(ctx, 1)
    this.duck.connect(this.buses.ambient)

    // continuous voices
    this.engine = new Engine(ctx, this.channel('engineIdle'))
    this.wash = new PressureWash(ctx, this.channel('pressureWash'))
    this.foam = new Foam(ctx, this.channel('foamDrips'))
    this.polisher = new Polisher(ctx, this.channel('polisher'))
    this.shimmer = new Shimmer(ctx, this.channel('shineSparkle'))
    this.ambient = new Ambient(ctx, this.channel('ambient'))
  }

  /** Per-sound strip: volume → its bus, plus the reverb send. */
  channel(name: SoundName, vol = 1) {
    const def = SOUND_DEFS[name]
    const g = gain(this.ctx, def.volume * vol)
    g.connect(def.bus === 'ambient' ? this.duck : this.buses[def.bus])
    if (def.reverb > 0) g.connect(gain(this.ctx, def.reverb)).connect(this.reverbIn)
    return g
  }

  start(t = this.ctx.currentTime) {
    if (this.started) return
    this.started = true
    this.engine.start(t)
    this.wash.start(t)
    this.foam.start(t)
    this.polisher.start(t)
    this.shimmer.start(t)
    this.ambient.start(t)
  }

  setMaster(v: number, seconds: number, at = this.ctx.currentTime) {
    const p = this.master.gain
    p.cancelScheduledValues(at)
    p.setValueAtTime(p.value, at)
    p.linearRampToValueAtTime(v, at + Math.max(0.01, seconds))
  }

  play(name: SoundName, o: ShotOpts & { volume?: number; at?: number } = {}) {
    const t = o.at ?? this.ctx.currentTime + 0.01
    if (name === 'engineStart') return this.engine.startup(t), this.duckFor(3)
    if (name === 'engineRev') return this.engine.blip(t), this.duckFor(1.5)
    const fn = SHOTS[name as keyof typeof SHOTS]
    if (!fn) return
    const ch = this.channel(name, o.volume ?? 1)
    const dur = fn(this.ctx, ch, t, o)
    if (SOUND_DEFS[name].duck) this.duckFor(dur)
    if (this.live) setTimeout(() => ch.disconnect(), (dur + 4) * 1000)
  }

  /** The bell that lands at the end of the shine sweep (scroll-synced). */
  sparkleBell(volume = 1) {
    const ch = this.channel('shineSparkle', volume)
    const dur = sparkleBell(this.ctx, ch, this.ctx.currentTime + 0.01)
    this.duckFor(dur)
    if (this.live) setTimeout(() => ch.disconnect(), (dur + 4) * 1000)
  }

  duckFor(sec: number) {
    const now = this.ctx.currentTime
    const p = this.duck.gain
    p.cancelScheduledValues(now)
    p.setValueAtTime(p.value, now)
    p.setTargetAtTime(FADE.duckDepth, now, FADE.duckAttack / 3)
    p.setTargetAtTime(1, now + Math.min(sec, 4) * 0.7, FADE.duckRelease / 3)
  }

  /** Drive every continuous voice. Call per frame (live) or stepped (offline). */
  update(t: number, dt: number, d: Drive) {
    this.engine.update(t, dt, { rpm: d.rpm, level: d.engineLevel, pan: d.pan, muffle: d.muffle })
    this.wash.update(t, dt, { level: d.wash, speed: d.washSpeed })
    this.foam.update(t, dt, { level: d.foam })
    this.polisher.update(t, dt, { level: d.polish })
    this.shimmer.update(t, dt, { level: d.shimmer, sweep: d.sweep })
    this.ambient.update(t, dt, { level: d.ambient })
  }
}
