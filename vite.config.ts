import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

/**
 * Dev-only: lets the page save its own hero render as the static poster.
 * Open http://localhost:5173/?capture=desktop (and ?capture=mobile at phone
 * size) → public/hero-poster.webp / public/hero-poster-mobile.webp.
 */
function posterCapture(): Plugin {
  const allowed = new Set(['hero-poster.webp', 'hero-poster-mobile.webp'])
  return {
    name: 'poster-capture',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__capture', (req, res) => {
        const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? ''
        if (req.method !== 'POST' || !allowed.has(name)) {
          res.statusCode = 400
          return res.end('bad request')
        }
        const chunks: Buffer[] = []
        req.on('data', (c) => chunks.push(c))
        req.on('end', () => {
          writeFileSync(join(server.config.root, 'public', name), Buffer.concat(chunks))
          res.end('saved ' + name)
        })
      })
    },
  }
}

/**
 * Dev-only: /sound-test → "Export all" posts each offline-rendered WAV here;
 * it is encoded to public/audio/<name>.webm (Opus) and .mp3 with the
 * npm-bundled ffmpeg.
 */
function audioExport(): Plugin {
  return {
    name: 'audio-export',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__audio', (req, res) => {
        const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? ''
        if (req.method !== 'POST' || !/^[a-z0-9_]+$/.test(name)) {
          res.statusCode = 400
          return res.end('bad request')
        }
        const chunks: Buffer[] = []
        req.on('data', (c) => chunks.push(c))
        req.on('end', () => {
          const dir = mkdtempSync(join(tmpdir(), 'lv-audio-'))
          try {
            const ffmpeg = createRequire(import.meta.url)('@ffmpeg-installer/ffmpeg').path as string
            const wav = join(dir, name + '.wav')
            writeFileSync(wav, Buffer.concat(chunks))
            const out = join(server.config.root, 'public', 'audio', name)
            const run = (args: string[]) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', wav, ...args])
            run(['-c:a', 'libopus', '-b:a', '48k', '-vbr', 'on', out + '.webm'])
            run(['-c:a', 'libmp3lame', '-b:a', '80k', out + '.mp3'])
            const kb = (f: string) => (statSync(f).size / 1024).toFixed(0)
            res.end(`webm ${kb(out + '.webm')} KB, mp3 ${kb(out + '.mp3')} KB`)
          } catch (e) {
            res.statusCode = 500
            res.end(String(e))
          } finally {
            rmSync(dir, { recursive: true, force: true })
          }
        })
      })
    },
  }
}

/**
 * Dev-only: /?render=portrait|landscape (src/dev/VideoRender.tsx) posts every
 * frame of the scroll timeline here; /__encode turns them into
 * public/video/<name>.mp4 (H.264, every frame a keyframe so scrubbing is instant,
 * faststart, no audio) and .webm (VP9), raising CRF until each is under 6 MB.
 */
function videoExport(): Plugin {
  const NAMES = { portrait: 'scroll-mobile', landscape: 'scroll-landscape' } as const
  const MAX_BYTES = 6 * 1024 * 1024
  const dirFor = (kind: string) => join(tmpdir(), `lv-frames-${kind}`)
  const read = (req: import('node:http').IncomingMessage) =>
    new Promise<Buffer>((ok) => {
      const chunks: Buffer[] = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => ok(Buffer.concat(chunks)))
    })
  return {
    name: 'video-export',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__frame', async (req, res) => {
        const q = new URL(req.url ?? '', 'http://x').searchParams
        const kind = q.get('kind') ?? ''
        if (req.method !== 'POST' || !(kind in NAMES)) {
          res.statusCode = 400
          return res.end('bad request')
        }
        const dir = dirFor(kind)
        const body = await read(req)
        if (q.get('reset')) {
          rmSync(dir, { recursive: true, force: true })
          mkdirSync(dir, { recursive: true })
          return res.end('reset')
        }
        if (q.get('poster')) {
          const name = `${NAMES[kind as keyof typeof NAMES]}-poster.webp`
          mkdirSync(join(server.config.root, 'public', 'video'), { recursive: true })
          writeFileSync(join(server.config.root, 'public', 'video', name), body)
          return res.end('saved ' + name)
        }
        const i = Number(q.get('i'))
        if (!Number.isInteger(i) || i < 0 || i > 9999) {
          res.statusCode = 400
          return res.end('bad frame')
        }
        writeFileSync(join(dir, String(i).padStart(4, '0') + '.png'), body)
        res.end('ok')
      })
      server.middlewares.use('/__encode', (req, res) => {
        const q = new URL(req.url ?? '', 'http://x').searchParams
        const kind = q.get('kind') ?? ''
        const fps = Number(q.get('fps')) || 30
        if (req.method !== 'POST' || !(kind in NAMES)) {
          res.statusCode = 400
          return res.end('bad request')
        }
        const dir = dirFor(kind)
        const frames = readdirSync(dir).filter((f) => f.endsWith('.png')).length
        const ffmpeg = createRequire(import.meta.url)('@ffmpeg-installer/ffmpeg').path as string
        const outDir = join(server.config.root, 'public', 'video')
        mkdirSync(outDir, { recursive: true })
        const base = join(outDir, NAMES[kind as keyof typeof NAMES])
        const input = ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(dir, '%04d.png')]
        const report: string[] = [`${frames} frames`]
        try {
          for (const [ext, crfs, args] of [
            [
              'mp4',
              [26, 28, 30, 32, 34, 36],
              (crf: number) => ['-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p',
                '-g', '1', '-keyint_min', '1', '-x264-params', 'keyint=1:scenecut=0', '-movflags', '+faststart', '-an'],
            ],
            [
              'webm',
              [34, 38, 42, 46, 50],
              (crf: number) => ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(crf), '-pix_fmt', 'yuv420p',
                '-g', '1', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-an'],
            ],
          ] as const) {
            let size = 0
            let used = 0
            for (const crf of crfs) {
              execFileSync(ffmpeg, [...input, ...args(crf), `${base}.${ext}`])
              size = statSync(`${base}.${ext}`).size
              used = crf
              if (size <= MAX_BYTES) break
            }
            report.push(`${ext} crf ${used}: ${(size / 1024 / 1024).toFixed(2)} MB`)
          }
          res.end(report.join(', '))
        } catch (e) {
          res.statusCode = 500
          res.end(String(e))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), posterCapture(), audioExport(), videoExport()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
  },
})
