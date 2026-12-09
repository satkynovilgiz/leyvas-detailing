export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (import.meta.env.DEV && new URLSearchParams(location.search).has('rm')))

/** Phones / tablets / small screens. */
export const isMobileDevice = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(max-width: 820px)').matches || window.matchMedia('(pointer: coarse)').matches)

/** Any touch input at all (phones, tablets, touch laptops). */
export const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(any-pointer: coarse)').matches || (navigator.maxTouchPoints ?? 0) > 0)

/** Mouse/trackpad device without touch: cursor-follow effects are worth running. */
export const hasFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !isTouchDevice()
