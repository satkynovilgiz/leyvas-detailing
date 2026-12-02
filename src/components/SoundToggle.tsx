import { useSyncExternalStore } from 'react'
import { sound } from '../audio/SoundManager'

/** Animated equalizer bars; static when muted. */
export function SoundToggle() {
  const on = useSyncExternalStore(sound.subscribe, () => sound.enabled)
  return (
    <button
      type="button"
      onClick={() => sound.toggle()}
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      title={on ? 'Sound on' : 'Sound off'}
      data-sfx-skip
      className="group relative grid h-10 w-10 place-items-center rounded-[10px] border border-white/[0.14] bg-white/[0.04] transition-colors duration-150 hover:border-white/[0.28]"
    >
      <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`eq-bar w-[3px] rounded-full ${on ? 'bg-accent' : 'bg-faint'}`}
            style={{ animationDelay: `${i * -0.23}s`, animationPlayState: on ? 'running' : 'paused', height: on ? undefined : '25%' }}
          />
        ))}
      </span>
    </button>
  )
}
