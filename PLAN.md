# Leyva's Detailing — build plan

## Concept
A dark "launch event" studio. One persistent WebGL canvas sits fixed behind the
page; the HTML scrolls over it. Scroll position is converted into a single
number, **chapter time `t` (0 → 6)**, and every camera move and effect is a
keyframe on that one axis (`src/scene/timeline.ts`). Effects are values
(`water`, `foam`, `sweep`, `dirt`, …) that the scene reads every frame. React
never re-renders on scroll.

## File structure
```
public/
  models/car.glb          CC-BY 4.0 "Car Concept" (meshopt, 3.7 MB)
  basis/                  KTX2 texture transcoder (model textures are KTX2)
  hdri/studio_small_03_1k.hdr  self-hosted studio HDRI (desktop only)
  gallery/                drop before/after photos here
src/
  config/business.ts      every business fact lives here (single source of truth)
  config/gallery.ts       list of gallery photos + before/after pairs
  scene/
    timeline.ts           ALL camera keyframes + effect keyframes  ← tweak here
    modelConfig.ts        MODEL_PATH, paint color, mesh-name matching
    store.ts              mutable scene state (scroll t, mouse, intro, quality)
    Experience.tsx        <Canvas> (lazy loaded chunk)
    Studio.tsx            floor (MeshReflectorMaterial), fog, area lights, env
    Car.tsx               loads GLB, orients, rolls in, wheel spin, shaders
    paintShader.ts        onBeforeCompile: dust → gloss sweep, water beads, light band
    WaterFx.tsx           GPU spray particles + foam points sampled on the paint
    Lights.tsx            light bar, rim glint, cabin glow, underglow
    CameraRig.tsx         samples the GSAP timeline at t, mouse parallax
    Effects.tsx           bloom, vignette, light chromatic aberration
  components/             Nav, Hero, Services, Packages, Vehicles, HowItWorks,
                          InfoStrip, Booking, Gallery, BeforeAfter, Footer,
                          Loader, Cursor, Magnetic, TiltCard, SplitHeading
  lib/                    smooth scroll (Lenis + ScrollTrigger), media queries, sms link
```

## Scroll → chapter mapping
Each chapter has a DOM anchor. When the anchor's centre hits the viewport
centre, `t` equals that chapter's index; between anchors `t` is interpolated
linearly, then eased with damping in the render loop.

| t | Anchor (section)            | Camera                              | Effects |
|---|-----------------------------|-------------------------------------|---------|
| 0 | Hero (intro is time-based)  | 3/4 front, eye level                | headlights fade on, car rolls in from darkness, wheels roll |
| 1 | Services · Exterior Wash    | slow orbit to the side profile      | spray 0→1→0, foam builds then rinses, water beads slide on the paint |
| 2 | Services · Wax & Polish     | rear 3/4, slightly higher           | light bar sweeps front→rear; roughness 0.6→0.05, clearcoat 0→1 behind it |
| 3 | Services · Wheel Detailing  | low dive to the front wheel         | brake dust fades off the rim, wheel spins, blue rim glint |
| 4 | Services · Interior Cleaning| push in to the side window          | warm cabin light comes up |
| 5 | Packages (through How it works) | pull back to hero 3/4, car rotates | blue underglow pulses, page scrim darkens for legibility |
| 6 | Booking                     | low wide hero angle                 | underglow at full strength |

## Device tiers
- **Desktop:** reflector floor, HDRI + 3 area lights, ~5k spray particles, full post FX, dpr [1, 2], PerformanceMonitor steps quality down if fps drops.
- **Mobile:** static hero poster shows instantly; a simplified scene loads after idle (no reflector, no HDRI download, ~1.2k particles, bloom only, dpr ≤ 1.5).
- **Reduced motion:** no Lenis and no scroll-scrubbed camera. The scene is a still hero render and every section is shown without animation.

## Content rules
Only the facts supplied by the owner, as recorded in `src/config/business.ts`. No prices, ratings, testimonials or stats.
