/**
 * Copy and tuning for the "Bay Area Vice" look. Business facts (phone, packages,
 * add-ons…) stay in business.ts; images come from /images via `npm run images`.
 */

export const HERO = {
  /** cut out of the night in the hero when there is no images/logo.png */
  maskWord: "LEYVA'S",
  tagline: 'Mobile detailing · Bay Area',
  headline: 'Make it shine',
  body: 'Interior, exterior, wax & polish and more, done wherever your car is parked.',
  imageAlt: 'Painted poster of a glossy black sports car on a palm-lined Bay Area street at sunset',
  /**
   * Focal points (object-position) that keep the man's face and the car's
   * headlight on screen. In hero.png (4:5) the face sits at ~77% / 20% and the
   * headlight at ~27-45% / 66%.
   *  - portrait: phones crop the sides; 62% keeps both in view (face right edge
   *    ~81%, headlight from ~27%) on a 390×844 screen.
   *  - landscapeFallback: desktop while there is no hero-wide.png. The art is shown
   *    whole (object-fit: contain) at the right, over a blurred copy of itself.
   *  - wide: hero-wide.png on landscape screens.
   */
  imagePosition: { portrait: '62% 50%', landscapeFallback: '88% 50%', wide: '50% 45%' },
  /** scroll length of the fly-through, in svh (desktop / phones) */
  flight: 150,
  flightMobile: 90,
  /** svh the finished hero (headline + buttons) stays fully visible before the
   *  first panel starts to wipe over it */
  hold: 60,
  holdMobile: 70,
  /** how far the letters scale up */
  zoom: 30,
  zoomMobile: 16,
}

export type PanelId = 'wash' | 'wheels' | 'shine' | 'polish' | 'interior'

/**
 * svh each poster panel holds still, with headline + text + chips fully shown,
 * before the next one wipes in (on top of the ~5svh after the text finishes).
 */
export const PANEL_HOLD = 70

export const PANELS: {
  id: PanelId
  image: 'foam' | 'wheels' | 'hood' | 'polish' | 'interior'
  kicker: string
  title: string
  body: string
  points: string[]
  side: 'left' | 'right'
  imageAlt: string
  /** object-position on portrait (phones) and landscape (desktop) screens */
  imagePosition?: { portrait: string; landscape: string }
  /** where the text sits on phones (default 'top', over the sky) */
  mobileCopy?: 'top' | 'bottom'
}[] = [
  {
    id: 'wash',
    image: 'foam',
    kicker: '01 · Exterior',
    title: 'The wash',
    body: 'A careful contact wash lifts road grime off the paint, glass and trim. Then a hydrophobic sealant so water beads and rolls off.',
    points: ['Exterior contact wash', 'Hydrophobic sealant', 'At your location'],
    side: 'left',
    imageAlt: 'Painted poster of a black sports car being covered in snow foam on a Bay Area waterfront at sunset',
    // foam.png is 4:5; spray at the top-left, headlight at ~58% / 61%.
    // Desktop: 55% keeps spray + headlight. Phones: 70% keeps the headlight and car front.
    imagePosition: { portrait: '70% 50%', landscape: '50% 55%' },
  },
  {
    id: 'wheels',
    image: 'wheels',
    kicker: '02 · Wheels',
    title: 'The wheels',
    body: 'Brake dust and road film cleaned off the rims, so your wheels match the rest of the car.',
    points: ['Rims', 'Brake dust removal', 'Clean finish'],
    side: 'left',
    imageAlt: 'Painted close-up of a glossy sports car wheel with a red brake caliper, palm trees and the Bay Bridge behind',
    // wheels.png is square; hub at ~54% / 48%, red caliper on the right.
    // Text at the bottom on phones keeps the hub and spokes clear.
    imagePosition: { portrait: '56% 50%', landscape: '50% 46%' },
    mobileCopy: 'bottom',
  },
  {
    id: 'shine',
    image: 'hood',
    kicker: '03 · Finish',
    title: 'The shine',
    body: 'A clay bar reset pulls out what washing leaves behind, then wax brings back depth and gloss.',
    points: ['Clay bar reset', 'Wax', 'Deep gloss'],
    // copy on the left: the car's front and headlights sit on the right of the art
    side: 'left',
    imageAlt: 'Painted poster of a glossy black sports car on a wet waterfront at sunset, the Bay Bridge behind it',
    // hood.png is 4:5; the car spans ~43-77% of its height, headlights at ~61%.
    // Desktop crops top/bottom: 72% keeps the whole car. Phones crop the sides:
    // 88% keeps both headlights.
    imagePosition: { portrait: '88% 50%', landscape: '50% 72%' },
  },
  {
    id: 'polish',
    image: 'polish',
    kicker: '04 · Correction',
    title: 'The polish',
    body: 'Machine polishing and paint correction take out swirls and dull spots until the paint reflects like a mirror. Add them to any package.',
    points: ['Paint correction', 'Polishing', 'Add-on · price varies'],
    side: 'left',
    imageAlt: 'Painted poster of a polisher on a mirror-black car hood reflecting palm trees and the Bay Bridge at sunset',
    // polish.png is 4:5; the polisher sits top-right (x 48-100%, y 0-45%).
    // Desktop shows the top (polisher + pad); phones keep the right edge, and the
    // text goes to the bottom so it doesn't cover the polisher.
    imagePosition: { portrait: '100% 50%', landscape: '50% 22%' },
    mobileCopy: 'bottom',
  },
  {
    id: 'interior',
    image: 'interior',
    kicker: '05 · Cabin',
    title: 'The interior',
    body: 'The inside gets the same attention as the outside: vacuumed, wiped down and detailed, so the cabin you sit in every day feels fresh.',
    points: ['Vacuum', 'Detailed interior clean', 'Extraction', 'Odor removal', 'UV protectant'],
    // the steering wheel is on the left of the art, so the text goes right
    side: 'right',
    imageAlt: 'Painted view from inside a leather sports car cabin with pink ambient light, looking out at the San Francisco skyline at sunset',
    // interior.png is square: windshield view on top, dash at ~50%, console below.
    // Desktop keeps the skyline + dash; phones keep the centre, text at the bottom.
    imagePosition: { portrait: '50% 50%', landscape: '50% 40%' },
    mobileCopy: 'bottom',
  },
]

/**
 * Package card art (images/package-<tier>.png → npm run images). Tiers without
 * art show a placeholder in their metal colour. Focal point = object-position.
 */
// one matching set: the same supercar under a street lamp, lit in each tier's metal.
// 45% keeps the whole car plus the light beam in the 16:10 card frame.
export const PACKAGE_ART: Record<'bronze' | 'gold' | 'platinum', { alt: string; position: string }> = {
  bronze: { alt: 'Painted bronze supercar under a warm street lamp at night', position: '50% 45%' },
  gold: { alt: 'Painted gold supercar under a street lamp against a purple night sky', position: '50% 45%' },
  platinum: { alt: 'Painted silver supercar under a cool white street lamp at night', position: '50% 45%' },
}

/** Rotating tips on the loading screen. Facts only. */
export const LOADING_TIPS = [
  "TIP: Clay bar removes what washing can't.",
  'TIP: Ceramic coating makes water bead off.',
  'TIP: Wax brings back depth and gloss.',
  'TIP: We come to you, anywhere in the Bay Area.',
]
