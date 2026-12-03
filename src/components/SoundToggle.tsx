import { useSyncExternalStore } from 'react'
import { sound } from '../audio/SoundManager'

/** Small labelled "🔊 Sound" switch. Off by default; the first tap turns it on. */
export function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, () => sound.enabled)
  return (
    <button
      type="button"
      onClick={() => sound.toggle()}
      aria-pressed={on}
      aria-label="Sound"
      title={on ? 'Sound is on, tap to mute' : 'Sound is off, tap to turn on'}
      data-sfx-skip
      data-sound-toggle
      className={`inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-sm transition-colors duration-150 ${
        on ? 'border-accent/60 bg-accent/10 text-fg' : 'border-white/[0.14] bg-white/[0.04] text-muted hover:border-white/[0.28] hover:text-fg'
      }`}
    >
      <span aria-hidden="true" className={on ? '' : 'opacity-60 grayscale'}>
        {on ? '🔊' : '🔇'}
      </span>
      <span>Sound</span>
    </button>
  )
}
