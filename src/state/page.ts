// Tiny mutable store for page-wide flags. Nothing here triggers React renders
// by itself; subscribe() is for the few things that care (sound, hero).

type Listener = () => void

export const page = {
  /** chapter time from scroll: 0 hero … 8 booking (see CHAPTER_ANCHORS) */
  t: 0,
  /** the hero intro has played */
  revealed: false,
  reducedMotion: false,
  /** phone / tablet / coarse pointer */
  mobile: false,
}

/** DOM anchors for each integer chapter time t. */
export const CHAPTER_ANCHORS = ['#hero', '#wash', '#wheels', '#shine', '#polish', '#interior', '#packages', '#gallery', '#book']

const listeners = new Set<Listener>()
export function subscribe(fn: Listener) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const emit = () => listeners.forEach((l) => l())

export function setRevealed() {
  if (page.revealed) return
  page.revealed = true
  emit()
}
