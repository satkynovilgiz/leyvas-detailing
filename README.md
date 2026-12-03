# Leyva's Detailing website

A one-page site for Leyva's Detailing (mobile auto detailing, Santa Clara & the Bay Area),
built with a scroll-driven 3D car and a synthesized sound layer.

Stack: Vite + React + TypeScript, three.js via @react-three/fiber + drei + postprocessing,
GSAP + ScrollTrigger, Lenis, Tailwind CSS v4, Web Audio API.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the build at http://localhost:4173
```

URL flags: `?lite=1` shows the poster only (no WebGL), `?mode=video` / `?mode=webgl`
force the background mode. Dev-only: `?q=high` / `?q=low` force the 3D quality tier,
and `?rm=1` simulates prefers-reduced-motion.

## Performance safeguards

- **Phones never run WebGL.** They scrub a pre-rendered video of the same scene
  (`public/video/scroll-mobile.*`, 720×1280) from the scroll position. Desktops with
  ≤ 4 GB memory use the landscape version (`scroll-landscape.*`). The poster shows
  until the video can play through. See `src/components/ScrollVideo.tsx`.
- Desktops run the live scene. The quality tier (≤ 4 cores → `low`) is picked once at
  startup. When fps stays low, dpr steps down (at most twice), then bloom and
  chromatic aberration are dropped once. If the first 4 s average under 45 fps, or the
  WebGL context is lost, the page switches to the scroll video.
- Every shader is compiled before the canvas is shown (`src/scene/Warmup.tsx`).
- Nothing writes to `<html>` per frame: the scrim's opacity is set on its own element,
  only when it changes. Tilt / magnetic effects are mouse-only and measure once.
- Rendering and sound stop while the tab is hidden.

### Re-render the scroll videos

After changing the scene or `src/scene/timeline.ts`, run `npm run dev` and open (in a
desktop browser window larger than the video):

- `http://localhost:5173/?render=portrait` → `public/video/scroll-mobile.mp4/.webm/-poster.webp`
- `http://localhost:5173/?render=landscape` → `public/video/scroll-landscape.*`

The page steps through t = 0 → 6 (9 s at 30 fps), uploads each frame to the dev
server and encodes with the bundled ffmpeg: H.264 with every frame a keyframe
(instant seeking), faststart, no audio, plus a VP9 webm. CRF is raised until each file
is under 6 MB. It takes about 3 minutes; the status line shows progress.

## Edit business details

All text facts (phone, Instagram, hours, services, packages, steps) live in
`src/config/business.ts`. The SEO tags and LocalBusiness JSON-LD are in `index.html`.

Packages are Bronze / Gold / Platinum (`PACKAGES`, each with its title colour and
optional badge) plus `ADD_ONS` ("price varies"). There are no prices anywhere on the
site. Add-ons picked on the cards or in the form are added to the text message. If you
change them, update the `makesOffer` list in the JSON-LD too.

## Replace the car model

1. Put a `.glb` in `public/models/` (keep it under ~5 MB; compress with
   `npx gltf-transform optimize in.glb out.glb --compress meshopt --palette false`).
   **`--palette false` matters**: without it material names are lost.
2. Set `MODEL_PATH` in `src/scene/modelConfig.ts`, then build the lighter phone copy:
   `node scripts/make-mobile-model.mjs` (writes `public/models/car-mobile.glb`; keeps
   paint/glass meshes intact, simplifies the rest, drops the AO map).
3. Update the `MATCH` regexes in the same file so they match your model's material names
   (paint, glass, headlights, taillights, rims, interior), and `WHEEL_NODE` to match the
   wheel node names. Open the dev console; the model's materials and nodes are logged on load.
4. Update `MODEL_CREDIT` in `src/config/business.ts` (shown in the footer) for the new license.
5. Re-capture the posters: open `/?capture=desktop&q=high` at desktop size and
   `/?capture=mobile&q=low` at phone size in dev. They overwrite
   `public/hero-poster*.webp`. Then re-crop `public/og-image.jpg` (1200×630).

Camera angles and every effect for each chapter are keyframed in `src/scene/timeline.ts`.

## Add gallery photos

1. Drop images into `public/gallery/` (WebP or JPG, around 1600 px wide).
2. List them in `src/config/gallery.ts`:
   - `GALLERY`: `{ src: '/gallery/civic.webp', alt: 'Honda Civic after a full detail' }`
   - `BEFORE_AFTER`: `{ before: {src, alt}, after: {src, alt}, caption }` for the drag slider.

Until you add real photos, the section shows labelled placeholders.

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. On vercel.com, choose **Add New → Project**, import the repo. The Vite preset is detected
   (build `npm run build`, output `dist`). Deploy.
3. Once you have a domain, add `og:url` and make `og:image` / JSON-LD `image` absolute
   URLs in `index.html` (e.g. `https://yourdomain.com/og-image.jpg`).

`vercel.json` (and `public/_redirects` for Netlify) route the hidden `/sound-test` page.

## Sound

Off by default. The **🔊 Sound** button in the nav turns it on (remembered in
localStorage; a returning visitor who left it on hears it again after their first tap
or click). It fully suspends the AudioContext when muted or when the tab is hidden.

On phones there is no live synth: `src/audio/MobilePlayer.ts` plays the pre-rendered
files below as one-shots, one per chapter when scrolling into it
(`MOBILE_CHAPTER_SOUNDS` in `sounds.config.ts`), plus clicks and whooshes.

On desktop everything is synthesized live with Web Audio. Files in `src/audio/`:

| File | What it is |
|---|---|
| `sounds.config.ts` | **All volumes**: bus levels (`MIX`), per-sound volume and reverb send, engine tuning, cue points |
| `synth/engine.ts` | Procedural V8 engine |
| `synth/voices.ts` | Every other sound |
| `synth/core.ts` | Noise, filters, FM, generated reverb impulse response |
| `AudioEngine.ts` | Mixer: buses → master → compressor → limiter → soft clipper; studio reverb; ambient ducking |
| `SoundManager.ts` | Connects the page and 3D scene to the synth |
| `FilePlayer.ts` | Fallback player for the pre-rendered files |
| `render.ts` | Offline rendering and WAV export |
| `SoundTest.tsx` | The `/sound-test` page |

### Every sound, its trigger, and how to change it

| Sound | Trigger | Code |
|---|---|---|
| Engine (live) | Desktop only. Always running once sound is on. RPM follows scroll speed and settles to idle. Pans with the camera's orbit. Muffled in the interior chapter. Level per chapter in `ENGINE.levelByChapter` | `Engine` in `synth/engine.ts` |
| Engine start-up | When sound is turned on | `Engine.startup()` |
| Engine rev | Hovering the nav "Book Now" button; also scrolling into the finale (t 4.75) | `Engine.blip()` |
| Drive-in | Car arrival after the loader (doppler pitch drop + tire roll) | `driveIn` |
| Headlights on | Car arrival, as the lights come on | `headlightsOn` |
| Bass hit | Logo reveal (loader exit), and again under the booking section (t 5.75) | `bassHit` |
| Pressure wash | Wash chapter; swells with scroll speed | `PressureWash` |
| Foam / drips | Wash chapter foam, then drips while the paint is wet | `Foam` |
| Polisher | Wax & polish chapter, while the light bar is active | `Polisher` |
| Shine sparkle | Shimmer + rising sweep that tracks the light bar; bell when the sweep finishes | `Shimmer`, `sparkleBell` |
| Wheel glint | Wheels chapter (t 3.0) | `wheelGlint` |
| Door close | Interior chapter (t 3.55) | `doorClose` |
| Whoosh | Camera moves between chapters while scrolling fast | `whoosh` |
| Lock chirp | Booking form submit | `lockChirp` |
| UI click | Clicking buttons (and a quieter tick on hover) | `uiClick` |
| Ambient | Quiet dark pad, always on; ducks under other sounds | `Ambient` |

**To tweak a sound:** open `/sound-test` (dev or production; it is unlinked and noindex). It has a
button for every sound, an RPM slider, sliders for every continuous voice, and live mix
sliders with a peak meter. Copy the values you like into `MIX` in `sounds.config.ts`;
per-sound volume and reverb are in `SOUNDS`, and cue timings are the `cue` fields.
To change how a sound *sounds*, edit its function in `synth/voices.ts` or `synth/engine.ts`.

**After any change, re-export the fallback files:** in dev, open `/sound-test` → Enable
audio → **Export all**. This rewrites `public/audio/*.webm` and `*.mp3` (about 1.1 MB total).

**To use a recording instead of a synthesized sound:** replace the file with the same
name in `public/audio/`. It will only be heard in the fallback path, so for the normal path
you would also have the voice play the file (an `AudioBufferSourceNode` in place of the
synth function).

## Credits

- 3D model: "Car Concept" by Eric Chadwick / Darmstadt Graphics Group GmbH,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from the Khronos glTF sample
  assets. Recoloured, logos removed, compressed. Credited in the footer as the license requires.
- HDRI: "Studio Small 03" from Poly Haven (CC0).
- Audio: original, synthesized in code (see `public/audio/CREDITS.md`).
