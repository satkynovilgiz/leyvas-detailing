import { useEffect, useRef, useState } from 'react'
import { AudioEngine, SILENT, type Drive } from './AudioEngine'
import { ENGINE, MIX, SOUNDS, type Bus, type SoundName } from './sounds.config'

/**
 * Hidden debug page at /sound-test (not linked, noindex).
 * Preview every sound, drive the engine with an RPM slider, tweak the mix,
 * and (in dev) re-export the fallback files to /public/audio.
 */

const ONE_SHOTS: SoundName[] = [
  'engineStart',
  'engineRev',
  'driveIn',
  'headlightsOn',
  'shineSparkle',
  'wheelGlint',
  'whoosh',
  'doorClose',
  'bassHit',
  'lockChirp',
  'uiClick',
]

type Live = Omit<Drive, 'rpm'>

const LIVE_CONTROLS: { key: keyof Live; label: string }[] = [
  { key: 'engineLevel', label: 'Engine level' },
  { key: 'pan', label: 'Engine pan (-1…1)' },
  { key: 'muffle', label: 'Engine muffle (cabin)' },
  { key: 'wash', label: 'Pressure wash' },
  { key: 'washSpeed', label: 'Wash speed (scroll)' },
  { key: 'foam', label: 'Foam / drips' },
  { key: 'polish', label: 'Polisher' },
  { key: 'shimmer', label: 'Shine shimmer' },
  { key: 'sweep', label: 'Shine sweep position' },
  { key: 'ambient', label: 'Ambient pad' },
]

export default function SoundTest() {
  const eng = useRef<AudioEngine | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const [on, setOn] = useState(false)
  const [rpm, setRpm] = useState(ENGINE.idleRpm)
  const [live, setLive] = useState<Live>({ ...SILENT, engineLevel: 0.8 })
  const [mix, setMix] = useState({ ...MIX })
  const [peak, setPeak] = useState(0)
  const [log, setLog] = useState<string[]>([])
  const drive = useRef<Drive>({ ...SILENT })
  drive.current = { ...live, rpm }

  useEffect(() => {
    document.title = 'Sound test'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
  }, [])

  // drive loop + peak meter
  useEffect(() => {
    if (!on) return
    let raf = 0
    let last = performance.now()
    const an = ctxRef.current!.createAnalyser()
    an.fftSize = 1024
    eng.current!.master.connect(an)
    const buf = new Float32Array(an.fftSize)
    let hold = 0
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      eng.current!.update(ctxRef.current!.currentTime, dt, drive.current)
      an.getFloatTimeDomainData(buf)
      let p = 0
      for (const v of buf) p = Math.max(p, Math.abs(v))
      hold = Math.max(p, hold * 0.93)
      setPeak(hold)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [on])

  const enable = () => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext({ latencyHint: 'interactive' })
      eng.current = new AudioEngine(ctxRef.current)
      eng.current.start()
    }
    ctxRef.current.resume()
    eng.current!.setMaster(mix.master, 0.3)
    setOn(true)
  }

  const setBus = (k: keyof typeof MIX, v: number) => {
    setMix((m) => ({ ...m, [k]: v }))
    const e = eng.current
    if (!e) return
    const now = e.ctx.currentTime
    if (k === 'master') e.master.gain.setTargetAtTime(v, now, 0.05)
    else if (k === 'reverb') e.reverbReturn.gain.setTargetAtTime(v, now, 0.05)
    else e.buses[k as Bus].gain.setTargetAtTime(v, now, 0.05)
  }

  const exportAll = async () => {
    const { RENDERABLE, renderSound, encodeWav } = await import('./render')
    setLog(['Rendering…'])
    for (const name of RENDERABLE) {
      const buf = await renderSound(name)
      const res = await fetch(`/__audio?name=${SOUNDS[name].file}`, { method: 'POST', body: encodeWav(buf) })
      const msg = await res.text()
      setLog((l) => [...l, `${name}: ${msg}`])
    }
    setLog((l) => [...l, 'Done.'])
  }

  const peakDb = peak > 0 ? 20 * Math.log10(peak) : -Infinity

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 text-white sm:px-8">
      <h1 className="display text-3xl">Sound test</h1>
      <p className="mt-2 text-sm text-muted">
        Every sound is synthesized live with Web Audio. Volumes live in <code>src/audio/sounds.config.ts</code>.
      </p>

      {!on ? (
        <button className="btn btn-primary mt-8" onClick={enable}>
          Enable audio
        </button>
      ) : (
        <>
          <section className="glass mt-8 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-semibold">Engine</h2>
              <div className="flex gap-2">
                <button className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => eng.current?.play('engineStart')}>
                  Start-up
                </button>
                <button className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => eng.current?.play('engineRev')}>
                  Rev blip
                </button>
              </div>
            </div>
            <label className="mt-4 block text-sm">
              RPM target: <b>{Math.round(rpm)}</b> (live: {Math.round(eng.current?.engine.rpm ?? 0)})
              <input
                type="range"
                className="mt-2 w-full"
                min={ENGINE.idleRpm}
                max={ENGINE.maxRpm}
                step={10}
                value={rpm}
                onChange={(e) => setRpm(+e.target.value)}
              />
            </label>
          </section>

          <section className="glass mt-6 rounded-2xl p-5">
            <h2 className="font-semibold">One-shots</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {ONE_SHOTS.map((n) => (
                <button key={n} className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => eng.current?.play(n, { speed: 0.7 })}>
                  {n}
                </button>
              ))}
            </div>
          </section>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section className="glass rounded-2xl p-5">
              <h2 className="font-semibold">Continuous voices</h2>
              {LIVE_CONTROLS.map(({ key, label }) => (
                <label key={key} className="mt-3 block text-sm">
                  {label}: <b>{live[key].toFixed(2)}</b>
                  <input
                    type="range"
                    className="mt-1 w-full"
                    min={key === 'pan' ? -1 : 0}
                    max={1}
                    step={0.01}
                    value={live[key]}
                    onChange={(e) => setLive((l) => ({ ...l, [key]: +e.target.value }))}
                  />
                </label>
              ))}
            </section>

            <section className="glass rounded-2xl p-5">
              <h2 className="font-semibold">Mix</h2>
              {(Object.keys(MIX) as (keyof typeof MIX)[]).map((k) => (
                <label key={k} className="mt-3 block text-sm">
                  {k}: <b>{mix[k].toFixed(2)}</b>
                  <input
                    type="range"
                    className="mt-1 w-full"
                    min={0}
                    max={1.2}
                    step={0.01}
                    value={mix[k]}
                    onChange={(e) => setBus(k, +e.target.value)}
                  />
                </label>
              ))}
              <p className="mt-4 text-sm">
                Peak: <b className={peak > 0.97 ? 'text-red-400' : 'text-accent'}>{peakDb.toFixed(1)} dBFS</b>
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded bg-white/10">
                <div className="h-full bg-accent" style={{ width: `${Math.min(100, peak * 100)}%` }} />
              </div>
              <p className="mt-4 text-xs text-muted">Copy into MIX in sounds.config.ts:</p>
              <pre className="mt-1 overflow-x-auto rounded bg-black/40 p-3 text-xs">
                {JSON.stringify(Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, +v.toFixed(2)])), null, 2)}
              </pre>
            </section>
          </div>

          {import.meta.env.DEV && (
            <section className="glass mt-6 rounded-2xl p-5">
              <h2 className="font-semibold">Export fallback files</h2>
              <p className="mt-1 text-sm text-muted">
                Renders every sound offline and writes /public/audio/*.webm + *.mp3 (dev server only).
              </p>
              <button className="btn btn-primary mt-4 min-h-10 px-5 text-sm" onClick={exportAll}>
                Export all
              </button>
              <pre className="mt-3 max-h-64 overflow-auto text-xs text-muted">{log.join('\n')}</pre>
            </section>
          )}
        </>
      )}
    </main>
  )
}
