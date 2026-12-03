// Fallback for browsers without Web Audio: plays the pre-rendered files in
// /public/audio with <audio> elements. Same names and volumes as the synth.

import type { Drive } from './AudioEngine'
import { ENGINE, MIX, SOUND_DEFS, type SoundName } from './sounds.config'

const ext = (() => {
  try {
    return document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3'
  } catch {
    return 'mp3'
  }
})()

export const fileUrl = (name: SoundName) => `/audio/${SOUND_DEFS[name].file}.${ext}`

const level = (name: SoundName) => SOUND_DEFS[name].volume * MIX[SOUND_DEFS[name].bus] * MIX.master

export class FilePlayer {
  private master = 0
  private loops = new Map<SoundName, HTMLAudioElement>()
  private levels = new Map<SoundName, number>()

  constructor() {
    for (const name of ['engineIdle', 'pressureWash', 'foamDrips', 'polisher', 'ambient'] as SoundName[]) {
      const a = new Audio(fileUrl(name))
      a.loop = true
      a.volume = 0
      a.preload = 'auto'
      ;(a as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = false
      this.loops.set(name, a)
    }
  }

  start() {
    for (const a of this.loops.values()) a.play().catch(() => {})
  }

  setMaster(v: number) {
    const was = this.master
    this.master = v
    if (v === 0) {
      // fully stop the loops, not just volume 0
      for (const a of this.loops.values()) {
        a.volume = 0
        a.pause()
      }
    } else if (was === 0) this.start()
  }

  play(name: SoundName, o: { volume?: number } = {}) {
    if (this.master <= 0) return
    const a = new Audio(fileUrl(name))
    a.volume = Math.min(1, level(name) * (o.volume ?? 1) * this.master)
    a.play().catch(() => {})
  }

  update(d: Drive) {
    const set = (name: SoundName, v: number, rate = 1) => {
      const a = this.loops.get(name)
      if (!a) return
      const prev = this.levels.get(name) ?? 0
      const next = prev + (v - prev) * 0.08
      this.levels.set(name, next)
      a.volume = Math.min(1, Math.max(0, next * level(name) * this.master))
      if (Math.abs(a.playbackRate - rate) > 0.01) a.playbackRate = rate
    }
    set('engineIdle', d.engineLevel, Math.min(3, Math.max(0.6, d.rpm / ENGINE.idleRpm)))
    set('pressureWash', d.wash * (0.45 + 0.55 * d.washSpeed))
    set('foamDrips', d.foam)
    set('polisher', d.polish)
    set('ambient', d.ambient)
  }
}
