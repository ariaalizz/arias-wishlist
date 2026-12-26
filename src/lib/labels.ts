import type { Category, Item, Status } from '../../shared/constants'

export const categoryLabel: Record<Category, string> = { photocard: 'photocard', album: 'album', merch: 'merch' }
export const categoryTabs: { value: Category | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'photocard', label: 'Photocards' },
  { value: 'album', label: 'Albums' },
  { value: 'merch', label: 'Merch' },
]
export const statusLabel: Record<Status, string> = { wishlist: 'Wishlist', on_the_way: 'On the way', collected: 'Collected' }

export const ERAS = [
  'Border: Day One',
  'Border: Carnival',
  'Dimension: Dilemma',
  'Dimension: Answer',
  'Manifesto: Day 1',
  'Dark Blood',
  'Orange Blood',
  'Romance: Untold',
  'Desire: Unleash',
]
export const PC_TYPES = ['album pc', 'pob', 'lucky draw', 'weverse', 'broadcast', 'fansign', "season's greetings", 'membership', 'tour']

export const metaLine = (item: Item) => [categoryLabel[item.category], item.member ?? 'group', item.era].filter(Boolean).join(' · ')
