import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ADD_ONS, BUSINESS, PACKAGE_LABELS, type AddOn } from '../config/business'
import { useBooking } from '../state/booking'
import { smsHref } from '../lib/sms'
import { sound } from '../audio/SoundManager'
import { SplitHeading } from './ui/SplitHeading'
import { Magnetic } from './ui/Magnetic'
import { Reveal } from './ui/Reveal'
import { Picture } from './ui/Picture'
import { IMAGES } from '../config/images.gen'
import { decodeAhead } from '../lib/decodeAhead'
import { IconArrowUpRight, IconInstagram, IconMessage, IconPhone } from './ui/Icons'

type Fields = { name: string; phone: string; vehicle: string; date: string; city: string; notes: string }
const EMPTY: Fields = { name: '', phone: '', vehicle: '', date: '', city: '', notes: '' }

function buildMessage(f: Fields, pkg: string, addOns: readonly AddOn[]) {
  const lines = [
    `Hi ${BUSINESS.name}! I'd like a quote.`,
    `Name: ${f.name}`,
    `Phone: ${f.phone}`,
    `Vehicle: ${f.vehicle}`,
    `Package: ${pkg}`,
    addOns.length > 0 && `Add-ons: ${addOns.join(', ')}`,
    f.date && `Preferred date: ${new Date(f.date + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`,
    f.city && `City: ${f.city}`,
    f.notes && `Notes: ${f.notes}`,
  ]
  return lines.filter(Boolean).join('\n')
}

export function Booking() {
  const { pkg, setPkg, addOns, toggleAddOn } = useBooking()
  // keep the form's order stable whatever order they were picked in
  const chosen = ADD_ONS.filter((a) => addOns.includes(a))
  const [f, setF] = useState<Fields>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({})
  const [sent, setSent] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const statusRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  // decode the background art before the section scrolls in
  useEffect(() => {
    const t = sectionRef.current && decodeAhead(sectionRef.current, 1.2)
    return () => t?.kill()
  }, [])
  const uid = useId()
  const today = new Date().toISOString().slice(0, 10)

  const set = (k: keyof Fields) => (e: { target: { value: string } }) => {
    setF((p) => ({ ...p, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: typeof errors = {}
    if (!f.name.trim()) er.name = 'Please add your name.'
    if (f.phone.replace(/\D/g, '').length < 10) er.phone = 'Please add a phone number we can text back.'
    if (!f.vehicle.trim()) er.vehicle = 'Please tell us the vehicle (e.g. 2021 Tesla Model 3).'
    setErrors(er)
    if (Object.keys(er).length) {
      const first = Object.keys(er)[0]
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    const msg = buildMessage(f, PACKAGE_LABELS[pkg], chosen)
    setSent(msg)
    sound.play('lockChirp')
    // small delay lets the chime start before the OS hands off to Messages
    window.setTimeout(() => {
      window.location.href = smsHref(msg)
    }, 250)
    window.setTimeout(() => statusRef.current?.focus(), 50)
  }

  const copy = async () => {
    if (!sent) return
    try {
      await navigator.clipboard.writeText(sent)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const field = (k: keyof Fields) => ({
    id: `f-${k}`,
    value: f[k],
    onChange: set(k),
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `${uid}-${k}-err` : undefined,
  })
  const Err = ({ k }: { k: keyof Fields }) =>
    errors[k] ? (
      <p id={`${uid}-${k}-err`} className="mt-2 text-sm text-danger">
        {errors[k]}
      </p>
    ) : null
  const label = 'label mb-2 block'

  const preview = buildMessage(f, PACKAGE_LABELS[pkg], chosen)
    .split('\n')
    .filter((l) => !/:\s*$/.test(l))
    .join('\n')

  return (
    <section ref={sectionRef} id="book" tabIndex={-1} aria-labelledby="book-title" className="relative z-10 overflow-clip bg-night pb-24 outline-none lg:pt-16 lg:pb-32">
      {/*
        Rainy street art. Phones: a banner on top, the form below.
        Desktop: a full-screen background held in place (sticky) while the form
        scrolls on the dark left side; the street and car stay visible on the right.
      */}
      <div className="pointer-events-none relative h-[44svh] max-h-[420px] lg:absolute lg:inset-0 lg:h-auto lg:max-h-none" aria-hidden="true">
        <div className="relative h-full overflow-hidden lg:sticky lg:top-0 lg:h-[100svh]">
          <Picture
            img={IMAGES.booking}
            alt=""
            sizes="(min-width: 1024px) 100vw, 160vw"
            className="focal h-full w-full object-cover"
            style={{ ['--pos-portrait' as string]: '86% 55%', ['--pos-landscape' as string]: '72% 50%' }}
          />
          {/* phones: fade into the form below */}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--color-night)_0%,transparent_14%,transparent_55%,var(--color-night)_100%)] lg:hidden" />
          {/* desktop: keep the left side dark behind the form, blend top and bottom */}
          <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,var(--color-night)_0%,rgb(18_10_26/0.88)_34%,rgb(18_10_26/0.35)_52%,transparent_68%)] lg:block" />
          <div className="absolute inset-0 hidden bg-[linear-gradient(180deg,var(--color-night)_0%,transparent_10%,transparent_80%,var(--color-night)_100%)] lg:block" />
        </div>
      </div>
      <div className="relative mx-auto -mt-24 grid max-w-7xl gap-12 px-5 sm:px-8 lg:mt-0 lg:grid-cols-[minmax(0,36rem)_1fr] lg:gap-y-12">
        <div className="lg:col-start-1">
          <p className="kicker">Book</p>
          <SplitHeading id="book-title" className="display mt-4 text-[clamp(3.25rem,7.5vw,6.5rem)]" wordClass="grad-text">
            Start your detail
          </SplitHeading>
          <p className="mt-6 max-w-md leading-7 text-muted">
            Text us your car and get a quote. Fill in the form and your messages app opens with everything filled in, or reach out
            directly by Instagram DM or phone.
          </p>
          <Reveal className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <Magnetic strength={0.25}>
              <a href={BUSINESS.instagramDmUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost w-full sm:w-auto">
                <IconInstagram /> DM on Instagram <IconArrowUpRight /><span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Magnetic>
            <Magnetic strength={0.25}>
              <a href={`tel:${BUSINESS.phoneE164}`} className="btn btn-ghost w-full sm:w-auto">
                <IconPhone /> Call or text {BUSINESS.phoneDisplay}
              </a>
            </Magnetic>
          </Reveal>
          <p className="label mt-8 text-faint">
            {BUSINESS.hours} · {BUSINESS.serviceArea}
          </p>
        </div>

        <div className="menu-panel rounded-[20px] p-6 sm:p-8 lg:col-start-1">
          <p className="kicker mb-6 flex items-center gap-3 text-pink" aria-hidden="true">
            <span className="h-px w-8 bg-gradient-to-r from-pink to-orange" /> New detail
          </p>
          <form onSubmit={submit} noValidate aria-describedby={`${uid}-hint`}>
            <p id={`${uid}-hint`} className="mb-6 text-sm text-faint">
              Fields marked <span aria-hidden="true">*</span>
              <span className="sr-only">with an asterisk</span> are required
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="f-name" className={label}>
                  Name *
                </label>
                <input {...field('name')} className="field" autoComplete="name" required />
                <Err k="name" />
              </div>
              <div>
                <label htmlFor="f-phone" className={label}>
                  Phone *
                </label>
                <input {...field('phone')} className="field" type="tel" inputMode="tel" autoComplete="tel" required />
                <Err k="phone" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="f-vehicle" className={label}>
                  Vehicle *
                </label>
                <input {...field('vehicle')} className="field" placeholder="Year, make and model" required />
                <Err k="vehicle" />
              </div>
              <div>
                <label htmlFor="f-package" className={label}>
                  Package
                </label>
                <select id="f-package" className="field appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23d4bfcb%22 stroke-width=%221.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10" value={pkg} onChange={(e) => setPkg(e.target.value as typeof pkg)}>
                  {(Object.keys(PACKAGE_LABELS) as (keyof typeof PACKAGE_LABELS)[]).map((k) => (
                    <option key={k} value={k} className="bg-surface">
                      {PACKAGE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="f-date" className={label}>
                  Preferred date
                </label>
                <input {...field('date')} className="field [color-scheme:dark]" type="date" min={today} />
              </div>
              <fieldset className="sm:col-span-2">
                <legend className={label}>
                  Add-ons <span className="font-normal normal-case text-faint">(price varies)</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ADD_ONS.map((a) => (
                    <label
                      key={a}
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] border border-line bg-night/60 px-3 text-[0.9375rem] transition-colors hover:border-white/[0.24] has-[:checked]:border-pink/70 has-[:checked]:bg-pink/[0.1]"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 shrink-0 accent-[#ff2a6d]"
                        checked={addOns.includes(a)}
                        onChange={(e) => toggleAddOn(a, e.target.checked)}
                      />
                      {a}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="sm:col-span-2">
                <label htmlFor="f-city" className={label}>
                  City
                </label>
                <input {...field('city')} className="field" autoComplete="address-level2" placeholder="e.g. Santa Clara" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="f-notes" className={label}>
                  Notes
                </label>
                <textarea {...field('notes')} className="field min-h-28 resize-y" placeholder="Anything we should know" />
              </div>
            </div>
            <div className="mt-8">
              <Magnetic strength={0.15}>
                <button type="submit" className="btn btn-sunset w-full sm:w-auto" data-sfx-skip>
                  <IconMessage /> Send via text <IconArrowUpRight />
                </button>
              </Magnetic>
            </div>
          </form>

          <div ref={statusRef} tabIndex={-1} role="status" aria-live="polite" className="outline-none">
            {sent && (
              <div className="mt-6 rounded-[12px] border border-pink/30 bg-raised p-5 text-sm">
                <p className="font-medium">Your messages app should open with the details filled in</p>
                <p className="mt-2 leading-6 text-muted">
                  Didn't open? Text <a className="text-orange underline-offset-4 hover:underline" href={`tel:${BUSINESS.phoneE164}`}>{BUSINESS.phoneDisplay}</a>, or copy the message and send it as an Instagram DM.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={copy} className="btn btn-ghost min-h-10 px-4 text-sm">
                    {copied ? 'Copied' : 'Copy message'}
                  </button>
                  <a href={BUSINESS.instagramDmUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost min-h-10 px-4 text-sm">
                    <IconInstagram /> Open Instagram<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* the moment: the text this form will send, written as you type */}
        <figure className="m-0 lg:col-start-1 lg:max-w-[26rem]" aria-hidden="true">
          <div className="rounded-[20px] border border-line bg-surface/90 p-4">
            <div className="flex items-center justify-between border-b border-line px-1 pb-3 text-[0.8125rem]">
              <span className="text-faint">To</span>
              <span className="font-medium">{BUSINESS.name}</span>
              <span className="text-faint tabular-nums">{BUSINESS.phoneDisplay}</span>
            </div>
            <div className="flex min-h-40 flex-col justify-end pt-4">
              <p className="ml-auto max-w-[85%] rounded-[18px] rounded-br-[6px] bg-[linear-gradient(135deg,#ff2a6d,#fa741f)] px-4 py-3 text-[0.9375rem] leading-[1.375rem] whitespace-pre-line text-white">
                {preview}
              </p>
              <p className="mt-2 text-right text-xs text-faint">Text message</p>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-faint">This is the text your messages app opens with</figcaption>
        </figure>
      </div>
    </section>
  )
}
