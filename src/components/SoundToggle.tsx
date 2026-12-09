import { useSyncExternalStore } from 'react'
import { sound } from '../audio/SoundManager'
import { IconSpeaker } from './ui/Icons'

/** Labelled "Sound" switch. Off by default; the first tap turns it on. */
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
      className={`inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold tracking-[0.14em] uppercase transition-colors duration-150 ${
        on ? 'border-pink/70 bg-pink/15 text-fg' : 'border-white/[0.16] bg-night/50 text-muted hover:border-white/[0.32] hover:text-fg'
      }`}
    >
      <IconSpeaker on={on} />
      <span>Sound</span>
    </button>
  )
}
