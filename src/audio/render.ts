// Offline renders of the synthesized sounds → WAV, used by /sound-test to
// export the fallback files in /public/audio (encoded to .webm + .mp3 by the
// dev server, see vite.config.ts).

import { INTRO } from '../scene/timeline'
import { AudioEngine, SILENT, type Drive } from './AudioEngine'
import { SOUND_DEFS, type SoundName } from './sounds.config'

const LENGTH: Record<SoundName, number> = {
  engineIdle: 6,
  engineStart: 3.9,
  engineRev: 2.6,
  driveIn: INTRO.driveDuration + 1,
  headlightsOn: 1.7,
  pressureWash: 6,
  foamDrips: 8,
  polisher: 6,
  shineSparkle: 4.8,
  wheelGlint: 2,
  whoosh: 1.2,
  doorClose: 1.2,
  bassHit: 3.4,
  lockChirp: 1,
  uiClick: 0.25,
  ambient: 16,
}

/** Constant drive for each loop render. */
const LOOP_DRIVE: Partial<Record<SoundName, Partial<Drive>>> = {
  engineIdle: { engineLevel: 1 },
  pressureWash: { wash: 1, washSpeed: 0.5 },
  foamDrips: { foam: 1 },
  polisher: { polish: 1 },
  ambient: { ambient: 1 },
}

export const RENDERABLE = Object.keys(LENGTH) as SoundName[]

export async function renderSound(name: SoundName, sampleRate = 48000) {
  const loop = !!SOUND_DEFS[name].loop
  const warm = loop ? 1.5 : 0 // let loops settle before the body
  const xf = loop ? 1 : 0 // crossfade length for a seamless loop
  const body = LENGTH[name]
  const total = warm + body + xf
  const ctx = new OfflineAudioContext(2, Math.ceil(total * sampleRate), sampleRate)
  const eng = new AudioEngine(ctx, { unity: true })
  eng.setMaster(1, 0.01, 0)
  eng.start(0)

  const drive: Drive = { ...SILENT, ...(LOOP_DRIVE[name] ?? {}) }
  if (name === 'engineRev') drive.engineLevel = 0.85
  if (!loop) eng.play(name, { at: name === 'engineRev' ? 0.35 : 0.03 })
  const dt = 0.01
  for (let t = 0; t < total; t += dt) eng.update(t, dt, drive)

  const buf = await ctx.startRendering()
  const out = loop ? seamlessLoop(buf, warm, body, xf) : fadeOut(buf, 0.35)
  normalize(out, 0.89)
  return out
}

/** Cut [warm, warm+body] and crossfade its tail into its head (equal power). */
function seamlessLoop(buf: AudioBuffer, warm: number, body: number, xf: number) {
  const sr = buf.sampleRate
  const n = Math.floor(body * sr)
  const nx = Math.floor(xf * sr)
  const w0 = Math.floor(warm * sr)
  const out = new AudioBuffer({ length: n, numberOfChannels: buf.numberOfChannels, sampleRate: sr })
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch)
    const dst = out.getChannelData(ch)
    // loop body = src[w0+nx .. w0+nx+n]; its end is blended into src[w0 .. w0+nx]
    for (let i = 0; i < n; i++) dst[i] = src[w0 + nx + i]
    for (let i = 0; i < nx; i++) {
      const k = i / nx
      const j = n - nx + i
      dst[j] = src[w0 + nx + j] * Math.cos(k * Math.PI * 0.5) + src[w0 + i] * Math.sin(k * Math.PI * 0.5)
    }
  }
  return out
}

function fadeOut(buf: AudioBuffer, seconds: number) {
  const n = Math.floor(seconds * buf.sampleRate)
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n
  }
  return buf
}

function normalize(buf: AudioBuffer, target: number) {
  let peak = 0
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    for (const v of buf.getChannelData(ch)) peak = Math.max(peak, Math.abs(v))
  }
  if (peak < 1e-6) return
  const k = target / peak
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < d.length; i++) d[i] *= k
  }
}

/** 16-bit PCM WAV. */
export function encodeWav(buf: AudioBuffer) {
  const ch = buf.numberOfChannels
  const n = buf.length
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2))
  const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  out.setUint32(4, 36 + n * ch * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  out.setUint32(16, 16, true)
  out.setUint16(20, 1, true)
  out.setUint16(22, ch, true)
  out.setUint32(24, buf.sampleRate, true)
  out.setUint32(28, buf.sampleRate * ch * 2, true)
  out.setUint16(32, ch * 2, true)
  out.setUint16(34, 16, true)
  str(36, 'data')
  out.setUint32(40, n * ch * 2, true)
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c))
  let o = 44
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i]))
      out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true)
      o += 2
    }
  }
  return out.buffer
}
