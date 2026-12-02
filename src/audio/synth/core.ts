// Small Web Audio building blocks shared by every synthesized sound.
// Everything takes a BaseAudioContext so it renders both live (AudioContext)
// and offline (OfflineAudioContext, used to export the fallback files).

export type Ctx = BaseAudioContext

export const rand = (a: number, b: number) => a + Math.random() * (b - a)
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

const noiseCache = new WeakMap<Ctx, AudioBuffer>()

/** 3 s of white noise, cached per context. */
export function noiseBuffer(ctx: Ctx) {
  let b = noiseCache.get(ctx)
  if (!b) {
    const len = Math.floor(ctx.sampleRate * 3)
    b = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    noiseCache.set(ctx, b)
  }
  return b
}

/** Looping white-noise source (not started). */
export function noiseSrc(ctx: Ctx) {
  const s = ctx.createBufferSource()
  s.buffer = noiseBuffer(ctx)
  s.loop = true
  return s
}

/** Start a noise source at a random offset (avoids identical repeats). */
export function startNoise(s: AudioBufferSourceNode, t: number, dur?: number) {
  s.start(t, Math.random() * 2.5)
  if (dur !== undefined) s.stop(t + dur)
}

export function osc(ctx: Ctx, type: OscillatorType, freq: number) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.value = freq
  return o
}

export function gain(ctx: Ctx, v = 1) {
  const g = ctx.createGain()
  g.gain.value = v
  return g
}

export function filter(ctx: Ctx, type: BiquadFilterType, freq: number, Q = 0.707, gainDb = 0) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = Q
  f.gain.value = gainDb
  return f
}

export function panner(ctx: Ctx, pan = 0) {
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  return p
}

/** tanh soft-clip curve normalised to ±1. */
export function softClip(k: number, n = 4096) {
  const c = new Float32Array(n)
  const norm = Math.tanh(k)
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1
    c[i] = Math.tanh(k * x) / norm
  }
  return c
}

/** Exponential percussive envelope (attack → decay to silence). */
export function perc(p: AudioParam, t: number, peak: number, attack: number, decay: number) {
  p.setValueAtTime(0.0001, t)
  p.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack)
  p.exponentialRampToValueAtTime(0.0001, t + attack + decay)
}

/**
 * Stereo impulse response for a large, slightly dark studio:
 * early reflections + decaying noise tail that gets duller over time.
 */
export function impulseResponse(
  ctx: Ctx,
  o: { seconds: number; decay: number; preDelay: number; damping: number },
) {
  const sr = ctx.sampleRate
  const len = Math.floor(sr * o.seconds)
  const buf = ctx.createBuffer(2, len, sr)
  const early = [0.009, 0.017, 0.023, 0.031, 0.043, 0.057, 0.071]
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < len; i++) {
      const t = i / sr
      const env = Math.pow(1 - i / len, o.decay)
      // one-pole lowpass whose cutoff falls as the tail decays
      const a = 1 - o.damping * 0.92 * Math.min(1, t / (o.seconds * 0.55))
      lp += a * (Math.random() * 2 - 1 - lp)
      d[i] = lp * env * (t < 0.08 ? t / 0.08 : 1)
    }
    for (const [k, e] of early.entries()) {
      const idx = Math.floor((e + ch * 0.0027 + k * 0.0003) * sr)
      if (idx < len) d[idx] += (k % 2 ? -1 : 1) * (0.7 - k * 0.07)
    }
  }
  return buf
}

/** Simple FM voice: carrier sine, modulator with a decaying index. */
export function fm(
  ctx: Ctx,
  out: AudioNode,
  t: number,
  o: { carrier: number; ratio: number; index: number; indexDecay: number; peak: number; attack: number; decay: number },
) {
  const car = osc(ctx, 'sine', o.carrier)
  const mod = osc(ctx, 'sine', o.carrier * o.ratio)
  const idx = gain(ctx, 0)
  idx.gain.setValueAtTime(o.index, t)
  idx.gain.exponentialRampToValueAtTime(Math.max(1, o.index * 0.01), t + o.indexDecay)
  mod.connect(idx).connect(car.frequency)
  const g = gain(ctx, 0)
  perc(g.gain, t, o.peak, o.attack, o.decay)
  car.connect(g).connect(out)
  const end = t + o.attack + o.decay + 0.05
  car.start(t)
  mod.start(t)
  car.stop(end)
  mod.stop(end)
  return o.attack + o.decay
}
