import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Fetch + decode a lazy image well before it scrolls on screen, so a full-screen
 * panel never paints with a cold image (that was the ~130 ms frame on entry).
 * Fires once when the element's top is `ahead` viewports below the screen,
 * which is about when the previous panel is half way through.
 */
export function decodeAhead(el: Element, ahead = 1.5) {
  const imgs = [...el.querySelectorAll('img')]
  if (!imgs.length) return
  const run = () => {
    for (const img of imgs) {
      img.loading = 'eager'
      img.decode?.().catch(() => {})
    }
  }
  return ScrollTrigger.create({
    trigger: el,
    start: `top ${100 + ahead * 100}%`,
    once: true,
    onEnter: run,
    // landing mid-page (anchor link, reload): decode right away
    onRefresh: (self) => {
      if (self.progress > 0) run()
    },
  })
}
