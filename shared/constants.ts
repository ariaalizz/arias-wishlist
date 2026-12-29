export const MEMBERS = ['Jungwon', 'Jay', 'Jake', 'Sunghoon', 'Sunoo', 'Ni-ki'] as const
export const CATEGORIES = ['photocard', 'album', 'merch'] as const
export const STATUSES = ['wishlist', 'on_the_way', 'collected'] as const
export const SECTIONS = ['wishlist', 'collection'] as const
export const LAYOUTS = [4, 9] as const

export type Member = (typeof MEMBERS)[number]
export type Category = (typeof CATEGORIES)[number]
export type Status = (typeof STATUSES)[number]
export type Section = (typeof SECTIONS)[number]
export type Layout = (typeof LAYOUTS)[number]

export interface Item {
  id: string
  section: Section
  category: Category
  name: string
  member: Member | null
  era: string | null
  pcType: string | null
  version: string | null
  widthMm: number | null
  heightMm: number | null
  depthMm: number | null
  status: Status
  notes: string | null
  image: string | null
  binderId: string | null
  slot: number | null
  createdAt: number
}

export interface Binder {
  id: string
  name: string
  layout: Layout
  pages: number
  createdAt: number
}

export const MAX_IMAGE_BYTES = 1_500_000

// the status decides where an item lives: only things still wanted stay on the wishlist,
// anything on the way or already here belongs to the collection
export const sectionFor = (status: Status): Section => (status === 'wishlist' ? 'wishlist' : 'collection')
