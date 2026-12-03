export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (import.meta.env.DEV && new URLSearchParams(location.search).has('rm')))

/** Phones / tablets / small screens get the simplified scene. */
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

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Low-end hardware: few cores or little memory → simplified scene. */
export const isLowEndDevice = () => {
  if (typeof navigator === 'undefined') return false
  const cores = navigator.hardwareConcurrency || 8
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  return cores <= 4 || mem <= 4
}

/** ?lite=1 → poster only, no WebGL. */
export const isLiteMode = () => typeof location !== 'undefined' && new URLSearchParams(location.search).get('lite') === '1'

/** deviceMemory <= 4 GB (Chromium only; unknown elsewhere → false). */
export const isLowMemoryDevice = () => {
  if (typeof navigator === 'undefined') return false
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  return mem !== undefined && mem <= 4
}
