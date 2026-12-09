# Leyva's Detailing website

A one-page site for Leyva's Detailing (mobile auto detailing, Santa Clara & the Bay Area)
in a "Bay Area Vice" look: sunset neon, painted poster art and a cinematic scroll.
There is no 3D/WebGL: the depth comes from painted images moved with CSS/GSAP.

Stack: Vite + React + TypeScript, GSAP + ScrollTrigger + SplitText, Lenis (desktop only),
Tailwind CSS v4, Web Audio API. Fonts: Anton (headlines), Inter (text).

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the build at http://localhost:4173
npm run images     # rebuild the responsive images from /images
```

Dev-only URL flag: `?rm=1` simulates prefers-reduced-motion.

## Images

Source art lives in `images/` (kept out of `public/`, so the big PNGs are never deployed).
`npm run images` turns it into AVIF + WebP at several widths in `public/img/`, writes
`src/config/images.gen.ts`, and updates the hero `<link rel="preload">` in `index.html`.

| File | Used for |
|---|---|
| `images/hero.png` | Hero art seen through the letters, vertical 4:5. Phones and portrait screens, and the loading screen |
| `images/hero-wide.png` | *Optional* 16:9 hero for landscape screens. Until it exists, desktops show `hero.png` whole on the right over a blurred copy of itself |
| `images/foam.png` | "The Wash" poster panel |
| `images/wheels.png` | "The Wheels" poster panel |
| `images/hood.png` | "The Shine" poster panel |
| `images/polish.png` | "The Polish" poster panel |
| `images/interior.png` | "The Interior" poster panel |
| `images/package-bronze.png` (and `-gold`, `-platinum`) | *Optional* art at the top of each package card; tiers without art show a placeholder in their metal colour. Focal points in `PACKAGE_ART` |
| `images/booking.png` | Booking background (wide). Desktop: sticky behind the form, street on the right. Phones: banner above the form. Falls back to `hood.png` |
| `images/logo.png` | *Optional* logo (transparent PNG). Replaces the "LEYVA'S" lettering in the nav, footer and hero cut-out |

After replacing an image, run `npm run images`. If the subject moves, adjust the focal
points in `HERO.imagePosition` (`src/config/vice.ts`): on phones the face and the
headlight must both stay on screen.

Panels have their own focal points (`PANELS[].imagePosition`). On phones the panel text
sits at the top (in the sky), so keep the car in the lower half of panel art.

## How the page works

- **Loading screen** (`Loader.tsx`): the hero art, a spinning badge and rotating tips
  (`LOADING_TIPS`). Waits for fonts + hero image (at most 3.5 s), shown once per session.
- **Hero** (`Hero.tsx`): a night layer with the logo cut out of it (SVG mask) over the hero
  art. Scrolling scales the cut-out ~30× (16× on phones) so you fly through the letters,
  the art settles from 1.2 → 1, then the tagline and "MAKE IT SHINE" come in.
  Copy and tuning (word, scroll length, zoom) are in `HERO` in `src/config/vice.ts`.
- **Poster panels** (`PosterPanel.tsx`, content in `PANELS`): each is pulled up 100svh over
  the previous one, so it wipes in while that one is still on screen. Slow Ken Burns zoom,
  headline slides in from the side.
- **Packages**: "select your detail". Clicking a card selects that tier (gradient outline);
  "Get a quote" also preselects it in the booking form. Add-ons toggle into the quote.
- The hero and panels use CSS `position: sticky` rather than GSAP pinning (smoother on iOS).
  Every animation moves only `transform` / `opacity`.
- With prefers-reduced-motion: no zoom, sticking or Ken Burns, just fades.

## Edit business details

All facts (phone, Instagram, hours, packages, add-ons) live in `src/config/business.ts`.
Section copy (hero, panels, loading tips) is in `src/config/vice.ts`. The SEO tags and
LocalBusiness JSON-LD are in `index.html`.

Packages are Bronze / Gold / Platinum (`PACKAGES`, each with its title colour and
optional badge) plus `ADD_ONS` ("price varies"). There are no prices anywhere on the
site. If you change them, update the `makesOffer` list in the JSON-LD too.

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

Off by default. The **Sound** button in the nav turns it on (remembered in
localStorage; a returning visitor who left it on hears it again after their first tap
or click). It fully suspends the AudioContext when muted or when the tab is hidden.

On phones there is no live synth: `src/audio/MobilePlayer.ts` plays the pre-rendered
files below as one-shots, one per chapter when scrolling into it
(`MOBILE_CHAPTER_SOUNDS` in `sounds.config.ts`), plus clicks and whooshes.

Chapters follow the page: 0 hero, 1 the wash, 2 the wheels, 3 the shine, 4 the polish,
5 the interior, 6 packages, 7 the work, 8 booking (`CHAPTER_ANCHORS` in `src/state/page.ts`).

On desktop everything is synthesized live with Web Audio. Files in `src/audio/`:

| File | What it is |
|---|---|
| `sounds.config.ts` | **All volumes**: bus levels (`MIX`), per-sound volume and reverb send, engine tuning, cue points |
| `synth/engine.ts` | Procedural V8 engine |
| `synth/voices.ts` | Every other sound |
| `synth/core.ts` | Noise, filters, FM, generated reverb impulse response |
| `AudioEngine.ts` | Mixer: buses → master → compressor → limiter → soft clipper; studio reverb; ambient ducking |
| `SoundManager.ts` | Connects the page (scroll chapters, clicks) to the synth |
| `FilePlayer.ts` | Fallback player for the pre-rendered files |
| `render.ts` | Offline rendering and WAV export |
| `SoundTest.tsx` | The `/sound-test` page |

### Every sound, its trigger, and how to change it

| Sound | Trigger | Code |
|---|---|---|
| Engine (live) | Desktop only. Running once sound is on. RPM follows scroll speed and settles to idle. Muffled around "The Interior" (`VOICE_AT.cabin`). Level per chapter in `ENGINE.levelByChapter` | `Engine` in `synth/engine.ts` |
| Engine start-up | When sound is turned on | `Engine.startup()` |
| Engine rev | Hovering a "Book" button; also scrolling into the packages (t 5.85) | `Engine.blip()` |
| Bass hit | When the loading screen leaves, and again near the booking section (t 7.75) | `bassHit` |
| Pressure wash + foam | Swell around "The Wash" (`VOICE_AT.wash`) | `PressureWash`, `Foam` |
| Polisher + shimmer | Swell around "The Polish" (`VOICE_AT.polish`) | `Polisher`, `Shimmer` |
| Wheel glint | Scrolling into "The Wheels" (t 1.9) | `wheelGlint` |
| Door close | Scrolling into "The Interior" (t 4.9) | `doorClose` |
| Whoosh | Crossing a panel wipe while scrolling fast | `whoosh` |
| Lock chirp | Booking form submit | `lockChirp` |
| UI click | Clicking buttons (and a quieter tick on hover) | `uiClick` |
| Ambient | Quiet dark pad, always on; ducks under other sounds | `Ambient` |

`driveIn`, `headlightsOn` and `shineSparkle` are still in the synth (phones
play `shineSparkle` for "The Shine") and can be wired to new cues.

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

- Audio: original, synthesized in code (see `public/audio/CREDITS.md`).
