import type { Category, Item, Status } from '../../shared/constants'

export const categoryLabel: Record<Category, string> = { photocard: 'photocard', album: 'album', merch: 'merch' }
export const categoryTabs: { value: Category | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'photocard', label: 'Photocards' },
  { value: 'album', label: 'Albums' },
  { value: 'merch', label: 'Merch' },
]
export const statusLabel: Record<Status, string> = { wishlist: 'Wishlist', on_the_way: 'On the way', collected: 'Collected' }

// korean releases in order, from the given-taken debut to the latest
export const ERAS = [
  { name: 'Border: Day One', track: 'Given-Taken', year: 2020 },
  { name: 'Border: Carnival', track: 'Drunk-Dazed', year: 2021 },
  { name: 'Dimension: Dilemma', track: 'Tamed-Dashed', year: 2021 },
  { name: 'Dimension: Answer', track: 'Blessed-Cursed', year: 2022 },
  { name: 'Manifesto: Day 1', track: 'Future Perfect (Pass the MIC)', year: 2022 },
  { name: 'Dark Blood', track: 'Bite Me', year: 2023 },
  { name: 'Orange Blood', track: 'Sweet Venom', year: 2023 },
  { name: 'Memorabilia', track: 'special album', year: 2024 },
  { name: 'Romance: Untold', track: 'XO (Only If You Say Yes)', year: 2024 },
  { name: 'Romance: Untold -Daydream-', track: 'No Doubt', year: 2024 },
  { name: 'Desire: Unleash', track: 'Bad Desire (With or Without You)', year: 2025 },
  { name: 'The Sin: Vanish', track: 'Knife', year: 2026 },
  { name: 'The Sin: Bliss', track: 'Bloody Paradise', year: 2026 },
  { name: 'The Sin: Parallel World', track: 'I Want You', year: 2026 },
]
export const PC_TYPES = ['album pc', 'pob', 'lucky draw', 'weverse', 'broadcast', 'fansign', "season's greetings", 'membership', 'tour']

// rough typical sizes in mm (width, height, thickness). every release is a little different,
// so these are a starting point: measure the real one with a ruler for a perfect shelf
export const ALBUM_FORMATS: { label: string; size: [number, number, number] }[] = [
  { label: 'photobook', size: [190, 260, 22] },
  { label: 'ENGENE ver.', size: [130, 185, 14] },
  { label: 'digipack', size: [142, 142, 12] },
  { label: 'compact', size: [105, 150, 12] },
  { label: 'jewel case', size: [142, 125, 10] },
  { label: 'Weverse Albums', size: [112, 150, 8] },
]
export const VERSIONS = ['photobook ver.', 'ENGENE ver.', 'Weverse Albums ver.', 'digipack ver.', 'compact ver.', 'jewel ver.', 'POB ver.']

export const metaLine = (item: Item) => [categoryLabel[item.category], item.member ?? 'group', item.era].filter(Boolean).join(' · ')
