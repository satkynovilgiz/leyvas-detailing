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

export type PackageId = 'bronze' | 'gold' | 'platinum'

/** The owner's packages. No prices anywhere: every car is quoted. */
export const PACKAGES: {
  id: PackageId
  name: string
  /** small badge above the title */
  badge?: string
  /** title accent colour (subtle metallic) */
  accent: string
  featured?: boolean
  includes: string[]
}[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    accent: '#B0804F',
    includes: ['Light vacuum', 'Interior wipe down', 'Exterior contact wash'],
  },
  {
    id: 'gold',
    name: 'Gold',
    badge: 'Most popular',
    accent: '#C9A86A',
    featured: true,
    includes: ['Heavy vacuum', 'Detailed interior clean', 'Exterior contact wash', 'Exterior hydrophobic sealant', 'And more'],
  },
  {
    id: 'platinum',
    name: 'Platinum',
    badge: 'Full treatment',
    accent: '#D9DEE5',
    includes: ['Heavy vacuum', 'Detailed interior clean', 'Exterior contact wash', 'Clay bar reset', 'Wax', 'And more'],
  },
]

export const PACKAGE_LABELS: Record<PackageId | 'unsure', string> = {
  bronze: 'Bronze',
  gold: 'Gold',
  platinum: 'Platinum',
  unsure: 'Not sure yet',
}

/** Add-ons on top of any package. Price varies. */
export const ADD_ONS = [
  'Paint correction',
  'Interior UV protectant coat',
  'Ceramic coating',
  'Extraction',
  'Headlight restoration',
  'Odor removal',
  'Polishing',
] as const

export type AddOn = (typeof ADD_ONS)[number]
