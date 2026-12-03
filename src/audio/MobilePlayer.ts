// Phones: no procedural synth at all. Plays the pre-rendered files in
// /public/audio as one-shots through a single AudioContext (decoded on demand),
// so the context can be fully suspended between sounds. Same names and levels
// as the synth.

import { MIX, SOUND_DEFS, type SoundName } from './sounds.config'

/** mp3: the one format every mobile browser's decodeAudioData accepts. */
const url = (name: SoundName) => `/audio/${SOUND_DEFS[name].file}.mp3`

const level = (name: SoundName) => SOUND_DEFS[name].volume * MIX[SOUND_DEFS[name].bus] * MIX.master

/** Loop files are trimmed to this length when used as a chapter one-shot. */
const LOOP_SHOT_SECONDS = 2.4

export class MobilePlayer {
  private out: GainNode
  private buffers = new Map<SoundName, Promise<AudioBuffer | null>>()
  private ctx: AudioContext

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    this.out = ctx.createGain()
    this.out.gain.value = 0
    this.out.connect(ctx.destination)
  }

  start() {
    // decode the most likely first sounds ahead of time
    for (const n of ['engineStart', 'uiClick', 'whoosh'] as SoundName[]) this.load(n)
  }

  private load(name: SoundName) {
    let p = this.buffers.get(name)
    if (!p) {
      p = fetch(url(name))
        .then((r) => r.arrayBuffer())
        .then((b) => this.ctx.decodeAudioData(b))
        .catch(() => null)
      this.buffers.set(name, p)
    }
    return p
  }

  setMaster(v: number, seconds = 0.4) {
    const g = this.out.gain
    const now = this.ctx.currentTime
    g.cancelScheduledValues(now)
    g.setValueAtTime(g.value, now)
    g.linearRampToValueAtTime(v, now + Math.max(0.01, seconds))
  }

  play(name: SoundName, o: { volume?: number; speed?: number } = {}) {
    this.load(name).then((buf) => {
      if (!buf || this.ctx.state !== 'running') return
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      if (o.speed) src.playbackRate.value = 0.9 + 0.2 * Math.min(1, o.speed)
      const g = this.ctx.createGain()
      const v = Math.min(1, level(name) * (o.volume ?? 1))
      const now = this.ctx.currentTime
      g.gain.value = v
      src.connect(g).connect(this.out)
      if (SOUND_DEFS[name].loop) {
        // a short swell of the loop, not the endless bed
        g.gain.setValueAtTime(0, now)
        g.gain.linearRampToValueAtTime(v, now + 0.25)
        g.gain.setValueAtTime(v, now + LOOP_SHOT_SECONDS - 0.6)
        g.gain.linearRampToValueAtTime(0, now + LOOP_SHOT_SECONDS)
        src.start(now, 0, LOOP_SHOT_SECONDS)
      } else src.start(now)
    })
  }
}
