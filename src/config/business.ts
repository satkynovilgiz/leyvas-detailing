// Single source of truth for every business fact on the site.
// Only facts supplied by the owner. Do not add prices, ratings or testimonials.

export const BUSINESS = {
  name: "Leyva's Detailing",
  logo: "LEYVA'S DETAILING",
  instagramHandle: '@leyvas__detailing',
  instagramUrl: 'https://www.instagram.com/leyvas__detailing/',
  // ig.me opens a DM thread in the Instagram app when installed
  instagramDmUrl: 'https://ig.me/m/leyvas__detailing',
  phoneDisplay: '(669) 292-3191',
  phoneE164: '+16692923191',
  serviceArea: 'Santa Clara, the Bay Area & surrounding areas',
  hours: '8:30 AM – 6:00 PM',
  yelpUrl: 'https://m.yelp.com/biz/leyva-s-detailing-santa-clara',
} as const

export type ServiceId = 'exterior' | 'shine' | 'wheels' | 'interior'

export const SERVICES: {
  id: ServiceId
  chapter: number
  eyebrow: string
  title: string
  body: string
  points: string[]
  side: 'left' | 'right'
}[] = [
  {
    id: 'exterior',
    chapter: 1,
    eyebrow: 'Exterior',
    title: 'Exterior Hand Wash',
    body: 'A careful hand wash that lifts road grime off the paint, glass and trim, done wherever your car is parked.',
    points: ['Hand wash', 'Paint, glass & trim', 'At your location'],
    side: 'left',
  },
  {
    id: 'shine',
    chapter: 2,
    eyebrow: 'Finish',
    title: 'Wax & Polish',
    body: 'Wax and polish bring back depth and gloss so the paint looks rich and reflective again.',
    points: ['Wax', 'Polish', 'Deep gloss'],
    side: 'right',
  },
  {
    id: 'wheels',
    chapter: 3,
    eyebrow: 'Wheels',
    title: 'Wheel Detailing',
    body: 'Brake dust and road film cleaned off the rims so your wheels match the rest of the car.',
    points: ['Rims', 'Brake dust removal', 'Clean finish'],
    side: 'left',
  },
  {
    id: 'interior',
    chapter: 4,
    eyebrow: 'Cabin',
    title: 'Interior Cleaning',
    body: 'The inside gets the same attention as the outside, so the cabin you sit in every day feels fresh.',
    points: ['Interior cleaning', 'Cabin surfaces', 'Fresh & tidy'],
    side: 'right',
  },
]

export type PackageId = 'exterior' | 'full' | 'interior'

export const PACKAGES: {
  id: PackageId
  name: string
  tagline: string
  featured?: boolean
  includes: string[]
}[] = [
  {
    id: 'exterior',
    name: 'Exterior',
    tagline: 'For a clean, shining outside',
    includes: ['Exterior hand wash', 'Wax & polish', 'Wheel detailing'],
  },
  {
    id: 'full',
    name: 'Full Detail',
    tagline: 'Inside and out, the complete treatment',
    featured: true,
    includes: ['Exterior hand wash', 'Wax & polish', 'Wheel detailing', 'Interior cleaning'],
  },
  {
    id: 'interior',
    name: 'Interior',
    tagline: 'For a fresh, clean cabin',
    includes: ['Interior cleaning'],
  },
]

export const PACKAGE_LABELS: Record<PackageId | 'unsure', string> = {
  exterior: 'Exterior',
  full: 'Full Detail',
  interior: 'Interior',
  unsure: 'Not sure yet',
}

export const VEHICLES = [
  'Daily drivers',
  'Teslas & EVs',
  'SUVs',
  'Performance cars',
  'Classics',
  'Exotics',
]

export const STEPS = [
  { n: 1, title: 'Reach out', body: 'Send a DM on Instagram or a text with your car and what you need.' },
  { n: 2, title: 'Get a quote', body: 'We reply with a quote for your vehicle and the package you choose.' },
  { n: 3, title: 'We come to you', body: 'Mobile service across Santa Clara, the Bay Area & surrounding areas.' },
  { n: 4, title: 'Enjoy the shine', body: 'Drive off in a car that looks and feels cared for.' },
]

export const MODEL_CREDIT = {
  title: 'Car Concept',
  author: 'Eric Chadwick / Darmstadt Graphics Group GmbH',
  source: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
}
