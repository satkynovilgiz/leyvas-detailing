/**
 * ────────────────────────────────────────────────────────────────────────────
 *  SCROLL TIMELINE: every camera move and effect lives here.
 * ────────────────────────────────────────────────────────────────────────────
 *
 *  Scroll is converted into one number, chapter time `t`, from 0 to 6:
 *
 *    t = 0  Hero / Arrival      anchor: #hero
 *    t = 1  The Wash            anchor: [data-chapter="1"]  (Exterior card)
 *    t = 2  The Shine           anchor: [data-chapter="2"]  (Wax & Polish card)
 *    t = 3  Wheels              anchor: [data-chapter="3"]  (Wheel card)
 *    t = 4  Interior            anchor: [data-chapter="4"]  (Interior card)
 *    t = 5  Finale              anchor: #packages
 *    t = 6  Booking             anchor: #book
 *
 *  When an anchor's centre reaches the centre of the viewport, t equals its
 *  index; in between, t is interpolated linearly. Fractional t values (e.g.
 *  1.35) are fine for effect keys.
 *
 *  Coordinates are in "car space": the car is ~4.6 units long, its front
 *  points to +X, +Y is up, the floor is y = 0 and the car is centred at 0,0.
 */

export type Vec3 = [number, number, number]

export interface CameraKey {
  t: number
  name: string
  position: Vec3
  target: Vec3
  /** vertical field of view (degrees) on a landscape screen */
  fov: number
  /**
   * Where the car sits on screen, as a fraction of the viewport.
   * [0.18, 0] = 18% to the right of centre (leaves room for text on the left).
   */
  shift: [number, number]
  /** same, used on portrait / phone screens */
  shiftMobile: [number, number]
  /** GSAP ease used to travel INTO this key */
  ease?: string
}

export const CAMERA_KEYS: CameraKey[] = [
  {
    t: 0,
    name: 'hero',
    position: [5.3, 1.25, 6.4],
    target: [0, 0.62, 0],
    fov: 32,
    shift: [0.21, 0.02],
    shiftMobile: [-0.02, 0.3],
  },
  {
    t: 1,
    name: 'wash',
    position: [0.8, 2.4, 9.4],
    target: [0, 0.55, 0],
    fov: 30,
    shift: [0.2, 0],
    shiftMobile: [0, 0.26],
    ease: 'power2.inOut',
  },
  {
    t: 2,
    name: 'shine',
    position: [-5.4, 2.0, 5.6],
    target: [0, 0.5, 0],
    fov: 30,
    shift: [-0.17, 0],
    shiftMobile: [0, 0.26],
    ease: 'power2.inOut',
  },
  {
    t: 3,
    name: 'wheels',
    position: [3.3, 0.5, 3.9],
    target: [1.35, 0.5, 0.9],
    fov: 30,
    shift: [0.16, 0],
    shiftMobile: [0, 0.24],
    ease: 'power3.inOut',
  },
  {
    t: 4,
    name: 'interior',
    position: [0.5, 2.05, 3.0],
    target: [-0.2, 0.75, 0],
    fov: 34,
    shift: [-0.16, 0],
    shiftMobile: [0, 0.24],
    ease: 'power3.inOut',
  },
  {
    t: 5,
    name: 'finale',
    position: [6.2, 2.4, 7.4],
    target: [0, 0.45, 0],
    fov: 30,
    shift: [0, 0.06],
    shiftMobile: [0, 0.1],
    ease: 'power3.inOut',
  },
  {
    t: 6,
    name: 'booking',
    position: [6.4, 1.3, -5.8],
    target: [0, 0.55, 0],
    fov: 30,
    shift: [-0.2, 0],
    shiftMobile: [0, 0.22],
    ease: 'power2.inOut',
  },
]

/**
 * Effect tracks. Each is a list of [t, value] pairs; values are interpolated
 * between pairs (power1.inOut). Before the first pair the first value holds,
 * after the last pair the last value holds.
 */
export const FX_KEYS = {
  /** 1 = dusty, matte paint (roughness ~0.6, no clearcoat); 0 = clean */
  dirt: [[0, 0.3], [0.9, 0.3], [1.4, 0.22]],
  /** spray particle intensity */
  water: [[0.45, 0], [0.75, 1], [1.2, 1], [1.5, 0]],
  /** soap foam on the body */
  foam: [[0.55, 0], [0.95, 1], [1.1, 1], [1.4, 0]],
  /** water beads on the paint (wiped away by the shine sweep) */
  wet: [[0.85, 0], [1.3, 1]],
  /** shine sweep, 0 = not started, 1 = passed the whole car (front → rear) */
  sweep: [[1.55, 0], [2.25, 1]],
  /** brightness of the moving light bar + glowing band on the paint */
  band: [[1.45, 0], [1.6, 1], [2.2, 1], [2.4, 0]],
  /** brake dust on the rims, 1 = dirty */
  wheelDirt: [[0, 1], [2.7, 1], [3.15, 0]],
  /** wheel spin speed multiplier during the wheel close-up */
  wheelSpin: [[2.55, 0], [2.95, 1], [3.45, 1], [3.8, 0]],
  /** blue rim glint light */
  rimLight: [[2.6, 0], [3.0, 1], [3.45, 1], [3.8, 0]],
  /** warm cabin light */
  cabin: [[3.4, 0], [3.95, 1], [4.4, 1], [4.85, 0.12]],
  /** accent-blue underglow */
  underglow: [[4.35, 0], [5, 0.75], [6, 1]],
  /** slow turntable rotation speed of the car */
  spin: [[4.5, 0], [5, 0.8], [6, 0.35]],
  /** dark page scrim over the canvas so text on Packages etc. stays readable */
  scrim: [[0, 0], [4.7, 0], [5.0, 0.6], [5.8, 0.6], [6, 0.5]],
} satisfies Record<string, [number, number][]>

export type FxName = keyof typeof FX_KEYS

/** DOM anchors for each integer t (see table above). */
export const CHAPTER_ANCHORS = [
  '#hero',
  '[data-chapter="1"]',
  '[data-chapter="2"]',
  '[data-chapter="3"]',
  '[data-chapter="4"]',
  '#packages',
  '#book',
]

/** Arrival intro (time-based, runs once after loading). */
export const INTRO = {
  headlightsDelay: 0.15,
  headlightsDuration: 1.1,
  driveDelay: 0.55,
  driveDuration: 3.2,
  /** start position of the car on its X axis (it drives toward +X) */
  startX: -16,
}

/** How much the camera follows the cursor (car-space units). */
export const PARALLAX = { x: 0.35, y: 0.18, damping: 3 }

/** How quickly the camera catches up with scroll (higher = snappier). */
export const SCROLL_DAMPING = 3.2
