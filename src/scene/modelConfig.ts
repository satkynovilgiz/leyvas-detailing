/**
 * ────────────────────────────────────────────────────────────────────────────
 *  CAR MODEL CONFIG
 * ────────────────────────────────────────────────────────────────────────────
 *  To use your own car: drop a .glb into /public/models/ and point MODEL_PATH
 *  at it. The car is auto-centred, scaled to CAR_LENGTH and turned so its
 *  headlights face +X. Then adjust the name patterns below so the scene can
 *  find the paint, wheels, glass and lights (open the .glb in
 *  https://gltf-viewer.donmccurdy.com to see mesh + material names).
 *
 *  If the file fails to load, a simple placeholder car is shown instead.
 */

export const MODEL_PATH = '/models/car.glb'
/** Lighter copy for phones / low-end devices: simplified, textures ≤1024px.
 *  Rebuild after replacing car.glb: `node scripts/make-mobile-model.mjs` */
export const MODEL_PATH_MOBILE = '/models/car-mobile.glb'

/** Length the model is scaled to (scene units ≈ metres). */
export const CAR_LENGTH = 4.6

/** Body colour. The original model is red; a deep midnight black shows gloss best. */
export const PAINT_COLOR = '#0c1626'
/** Secondary panels (roof, mirrors, trim). */
export const PAINT2_COLOR = '#07080a'

/** Material-name patterns (regex, case-insensitive). */
export const MATCH = {
  paintPrimary: /^paint 1/i,
  paintSecondary: /^paint 2/i,
  glass: /glass/i,
  headlight: /headlight/i,
  taillight: /brakelight/i,
  signal: /signallight/i,
  rim: /^rim|disc|tireside/i,
  interior: /interior|dashboard|floormat|panel sides/i,
}

/**
 * Materials whose textures carry third-party logos (the sample model's tyre
 * sidewalls show Khronos / 3D Commerce marks, which its licence excludes).
 * Their textures are stripped and replaced with a plain finish.
 */
export const STRIP_LOGO_MATERIALS = /tireside/i
/** Materials whose emissive texture is a glowing logo badge (the sample's unnamed trim material). */
export const STRIP_EMISSIVE_MATERIALS = /^$/

/** Node-name pattern for each wheel (the node that holds rim + tyre). */
export const WHEEL_NODE = /^wheel(front|rear)(l|r)$/i
/** Children of a wheel node that must NOT spin (brake calipers). */
export const WHEEL_STATIC_PART = /brakepad|caliper/i
/** Nodes to hide (the sample model's licence plate carries a third-party logo). */
export const HIDE_NODES = /license plate/i
