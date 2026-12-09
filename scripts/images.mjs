#!/usr/bin/env node
/**
 * Turns the source images in /images into responsive AVIF + WebP files in
 * /public/img, writes src/config/images.gen.ts (paths + real sizes), and
 * refreshes the hero <link rel="preload"> in index.html.
 *
 *   images/hero.png       the hero image seen through the logo, vertical 4:5 (phones,
 *                         portrait screens, the loading screen)
 *   images/hero-wide.png  optional: 16:9 version for landscape screens (desktop).
 *                         Until it exists, desktops get hero.png too.
 *   images/foam.png   "The Wash" poster panel
 *   images/wheels.png "The Wheels" poster panel
 *   images/hood.png   "The Shine" poster panel
 *   images/polish.png "The Polish" poster panel
 *   images/interior.png "The Interior" poster panel
 *   images/package-bronze.png / package-gold.png / package-platinum.png
 *                     optional: art at the top of each package card
 *   images/booking.png  booking background (wide; falls back to hood.png)
 *   images/logo.png   optional: the owner's logo (transparent PNG). When present it
 *                     replaces the "LEYVA'S" lettering in the nav, footer and hero mask.
 *
 * Sources stay out of /public so the big PNGs are never deployed. Files dropped
 * into public/vice/ are found too, but move them to images/ afterwards.
 * Run:  npm run images
 */
import sharp from 'sharp'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(root, 'images')
const OUT = join(root, 'public', 'img')
// public/ last: the owner's logo may be dropped in as public/logo.png
const DIRS = [SRC, join(root, 'public', 'vice'), join(root, 'public')]
const find = (name) => DIRS.flatMap((d) => ['png', 'webp', 'jpg', 'jpeg'].map((e) => join(d, `${name}.${e}`))).find(existsSync)

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

/** Writes <name>-<w>.avif/.webp for each width (never upscaled). */
async function responsive(input, name, widths) {
  const meta = await sharp(input).metadata()
  const ws = [...new Set(widths.map((w) => Math.min(w, meta.width)))].sort((a, b) => a - b)
  for (const w of ws) {
    const base = sharp(input).resize({ width: w })
    await base.clone().avif({ quality: 52, effort: 6 }).toFile(join(OUT, `${name}-${w}.avif`))
    await base.clone().webp({ quality: 78, effort: 6 }).toFile(join(OUT, `${name}-${w}.webp`))
  }
  // pre-blurred, darkened backdrop (~2 KB): stands in for a live CSS blur filter
  await sharp(input)
    .resize({ width: 64 })
    .blur(2.5)
    .modulate({ brightness: 0.55, saturation: 1.25 })
    .webp({ quality: 60 })
    .toFile(join(OUT, `${name}-blur.webp`))
  const set = (ext) => ws.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ')
  return {
    avif: set('avif'),
    webp: set('webp'),
    /** smallest file: loading screen, low-res fallback */
    small: `/img/${name}-${ws[0]}.webp`,
    /** tiny pre-blurred, darkened copy for full-screen backdrops */
    blur: `/img/${name}-blur.webp`,
    src: `/img/${name}-${ws[Math.min(1, ws.length - 1)]}.webp`,
    width: ws.at(-1),
    height: Math.round((meta.height / meta.width) * ws.at(-1)),
  }
}

const need = (name) => {
  const f = find(name)
  if (!f) throw new Error(`images/${name}.png is missing`)
  return f
}

const WIDTHS = [480, 828, 1280, 1920, 2560]
const gen = {
  hero: await responsive(need('hero'), 'hero', [480, 828, 1122, 1440]),
  heroWide: find('hero-wide') ? await responsive(find('hero-wide'), 'hero-wide', [1280, 1920, 2560]) : null,
  foam: await responsive(need('foam'), 'foam', WIDTHS),
  wheels: await responsive(need('wheels'), 'wheels', WIDTHS),
  hood: await responsive(need('hood'), 'hood', WIDTHS),
  polish: await responsive(need('polish'), 'polish', WIDTHS),
  interior: await responsive(need('interior'), 'interior', WIDTHS),
  // missing art falls back to the closest existing image
  booking: await responsive(find('booking') ?? need('hood'), 'booking', [640, 1280, 1920]),
  packages: {},
  logo: null,
}
// cards are ~400 px wide on desktop, full width on phones
for (const tier of ['bronze', 'gold', 'platinum']) {
  const f = find(`package-${tier}`)
  if (f) gen.packages[tier] = await responsive(f, `package-${tier}`, [480, 828])
}

const logoFile = find('logo')
if (logoFile) {
  const meta = await sharp(logoFile).metadata()
  // 1200 px wide is enough for the huge hero mask; the nav uses the same file
  const w = Math.min(meta.width, 1200)
  const h = Math.round((meta.height / meta.width) * w)
  await sharp(logoFile).resize({ width: w }).png({ compressionLevel: 9, palette: true }).toFile(join(OUT, 'logo.png'))
  await sharp(logoFile).resize({ width: w }).webp({ quality: 90, alphaQuality: 100 }).toFile(join(OUT, 'logo.webp'))
  gen.logo = { src: '/img/logo.png', webp: '/img/logo.webp', width: w, height: h }
}

writeFileSync(
  join(root, 'src', 'config', 'images.gen.ts'),
  `// GENERATED by scripts/images.mjs (npm run images). Do not edit by hand.\n` +
    `export const IMAGES = ${JSON.stringify(gen, null, 2)} as const\n`,
)

// hero preload: same srcset/sizes as the hero <img>
const html = join(root, 'index.html')
// (media queries match the <picture> in Hero.tsx, so each screen preloads only its own image)
const preload = (img, media) =>
  `<link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="${img.avif}" imagesizes="100vw"${media ? ` media="${media}"` : ''} />`
const block = [
  '<!-- hero-preload:start -->',
  gen.heroWide ? preload(gen.heroWide, '(orientation: landscape)') : null,
  preload(gen.hero, gen.heroWide ? '(orientation: portrait)' : null),
  '<!-- hero-preload:end -->',
]
  .filter(Boolean)
  .join('\n    ')
const doc = readFileSync(html, 'utf8')
if (!doc.includes('<!-- hero-preload:start -->')) throw new Error('index.html: hero-preload markers missing')
writeFileSync(html, doc.replace(/<!-- hero-preload:start -->[\s\S]*?<!-- hero-preload:end -->/, block))

console.log('images:', JSON.stringify(gen, null, 1))
