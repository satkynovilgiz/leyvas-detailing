import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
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

export default defineConfig({
  plugins: [react(), tailwindcss(), posterCapture(), audioExport()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
  },
})
