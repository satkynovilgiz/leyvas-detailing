/**
 * GALLERY: drop photos into /public/gallery and list them here.
 *
 *   GALLERY       → grid of photos (hover zoom)
 *   BEFORE_AFTER  → drag sliders comparing two photos of the same car/angle
 *
 * Tips: export JPG/WebP around 1600px on the long edge, ~300 KB or less.
 * Write real alt text describing what's in each photo.
 *
 * While both lists are empty, tasteful placeholders are shown instead.
 */
export interface Photo {
  src: string
  alt: string
  /** optional caption, e.g. "Tesla Model Y · full detail" */
  caption?: string
  /** optional responsive sources, e.g. '/gallery/x-800.webp 800w, /gallery/x.webp 1600w' */
  srcSet?: string
  /** intrinsic size; sets the slider's aspect ratio (before & after must match) */
  width?: number
  height?: number
}

export const GALLERY: Photo[] = [
  // { src: '/gallery/model-y-exterior.jpg', alt: 'White Tesla Model Y after an exterior detail', caption: 'Tesla Model Y · exterior' },
]

export const BEFORE_AFTER: { before: Photo; after: Photo; caption?: string }[] = [
  // AI-generated illustration (sources in /photos-raw). Swap for real photos when available.
  {
    before: {
      src: '/gallery/before.webp',
      srcSet: '/gallery/before-800.webp 800w, /gallery/before.webp 1600w',
      width: 1600,
      height: 900,
      alt: 'Illustration: dark sports car covered in mud and dust, wheel and door side',
    },
    after: {
      src: '/gallery/after.webp',
      srcSet: '/gallery/after-800.webp 800w, /gallery/after.webp 1600w',
      width: 1600,
      height: 900,
      alt: 'Illustration: the same car clean and glossy, wheel and door side',
    },
    caption: 'Illustration — real photos coming soon.',
  },
  // {
  //   before: { src: '/gallery/civic-before.jpg', alt: 'Honda Civic hood covered in dust before detailing' },
  //   after: { src: '/gallery/civic-after.jpg', alt: 'Same Honda Civic hood glossy after wax and polish' },
  //   caption: 'Honda Civic · wax & polish',
  // },
]

/** Shown only while BEFORE_AFTER is empty, so the slider can be previewed. */
export const BEFORE_AFTER_PLACEHOLDER = {
  before: { src: '/gallery/placeholder-before.svg', alt: 'Placeholder: matte, dusty paint panel' },
  after: { src: '/gallery/placeholder-after.svg', alt: 'Placeholder: deep glossy paint panel' },
  caption: 'Sample preview. Your before/after photos go here.',
}
