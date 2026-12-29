import { sectionFor, type Binder, type Category, type Item, type Member } from '../../shared/constants'

const tones: Record<Member | 'group', [string, string]> = {
  Jungwon: ['#cfe3ff', '#8fb4f0'],
  Jay: ['#e2e2e2', '#9a9a9a'],
  Jake: ['#ffe2b8', '#f2b46b'],
  Sunghoon: ['#d9f0ff', '#7fb8de'],
  Sunoo: ['#ffd6e4', '#f29ab8'],
  'Ni-ki': ['#e4dcff', '#a693e8'],
  group: ['#f3d9d9', '#b23a48'],
}

// fake "cutouts" so the demo has color without shipping real photos
function art(category: Category, member: Member | null, label: string) {
  const palette = Object.values(tones)
  const hash = [...label].reduce((h, c) => h + c.charCodeAt(0), 0)
  const [light, dark] = category === 'album' ? palette[hash % palette.length] : tones[member ?? 'group']
  const initial = (member ?? label).slice(0, 1)
  const shapes = {
    photocard: `<rect x="6" y="6" width="188" height="288" rx="14" fill="${light}" stroke="${dark}" stroke-width="3"/>
      <circle cx="100" cy="118" r="44" fill="${dark}" opacity=".55"/>
      <path d="M30 294c6-62 36-96 70-96s64 34 70 96z" fill="${dark}" opacity=".55"/>
      <text x="100" y="134" font-size="46" text-anchor="middle" fill="#fff" font-family="Georgia,serif">${initial}</text>`,
    album: `<rect x="10" y="50" width="180" height="200" rx="4" fill="${light}" stroke="${dark}" stroke-width="3"/>
      <circle cx="100" cy="150" r="58" fill="none" stroke="${dark}" stroke-width="2"/>
      <circle cx="100" cy="150" r="14" fill="${dark}"/>
      <text x="100" y="236" font-size="15" text-anchor="middle" fill="${dark}" font-family="monospace">${label.slice(0, 18)}</text>`,
    merch: `<rect x="88" y="150" width="24" height="130" rx="10" fill="${dark}"/>
      <circle cx="100" cy="100" r="62" fill="${light}" stroke="${dark}" stroke-width="3"/>
      <path d="M100 62l10 28 28 10-28 10-10 28-10-28-28-10 28-10z" fill="${dark}"/>`,
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300">${shapes[category]}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

type Seed = Omit<Item, 'id' | 'image' | 'createdAt' | 'notes' | 'binderId' | 'slot' | 'version' | 'widthMm' | 'heightMm' | 'depthMm'> &
  Partial<Pick<Item, 'notes' | 'binderId' | 'slot' | 'version' | 'widthMm' | 'heightMm' | 'depthMm'>>

const seeds: Seed[] = [
  { section: 'wishlist', category: 'photocard', name: 'Romance: Untold weverse pob', member: 'Sunghoon', era: 'Romance: Untold', pcType: 'pob', status: 'wishlist' },
  { section: 'wishlist', category: 'photocard', name: 'Dark Blood lucky draw', member: 'Sunoo', era: 'Dark Blood', pcType: 'lucky draw', status: 'on_the_way', notes: 'trade, shipping from seoul' },
  { section: 'wishlist', category: 'album', name: 'Border: Day One (dusk ver.)', member: null, era: 'Border: Day One', pcType: null, status: 'wishlist' },
  { section: 'wishlist', category: 'photocard', name: 'Orange Blood ktown4u pob', member: 'Jungwon', era: 'Orange Blood', pcType: 'pob', status: 'wishlist' },
  { section: 'wishlist', category: 'merch', name: 'official light stick ver. 2', member: null, era: null, pcType: null, status: 'wishlist' },
  { section: 'wishlist', category: 'photocard', name: 'Manifesto: Day 1 broadcast pc', member: 'Ni-ki', era: 'Manifesto: Day 1', pcType: 'broadcast', status: 'collected' },
  { section: 'wishlist', category: 'photocard', name: 'Desire: Unleash album pc', member: 'Jake', era: 'Desire: Unleash', pcType: 'album pc', status: 'wishlist' },
  { section: 'collection', category: 'photocard', name: 'Dark Blood album pc', member: 'Sunghoon', era: 'Dark Blood', pcType: 'album pc', status: 'collected', binderId: 'b-hoon', slot: 0 },
  { section: 'collection', category: 'photocard', name: 'Romance: Untold soundwave pob', member: 'Sunghoon', era: 'Romance: Untold', pcType: 'pob', status: 'collected', binderId: 'b-hoon', slot: 1 },
  { section: 'collection', category: 'photocard', name: 'Orange Blood weverse pob', member: 'Sunghoon', era: 'Orange Blood', pcType: 'pob', status: 'collected', binderId: 'b-hoon', slot: 3 },
  { section: 'collection', category: 'photocard', name: 'Dark Blood album pc', member: 'Jay', era: 'Dark Blood', pcType: 'album pc', status: 'collected', binderId: 'b-dark', slot: 0 },
  { section: 'collection', category: 'photocard', name: 'Dark Blood album pc', member: 'Jake', era: 'Dark Blood', pcType: 'album pc', status: 'collected', binderId: 'b-dark', slot: 1 },
  { section: 'collection', category: 'photocard', name: 'Dark Blood album pc', member: 'Sunoo', era: 'Dark Blood', pcType: 'album pc', status: 'collected', binderId: 'b-dark', slot: 4 },
  { section: 'collection', category: 'photocard', name: 'Dimension: Dilemma album pc', member: 'Ni-ki', era: 'Dimension: Dilemma', pcType: 'album pc', status: 'collected' },
  { section: 'collection', category: 'album', name: 'Border: Day One', member: null, era: 'Border: Day One', pcType: null, status: 'collected', version: 'dusk ver.', widthMm: 182, heightMm: 254, depthMm: 22 },
  { section: 'collection', category: 'album', name: 'Border: Carnival', member: null, era: 'Border: Carnival', pcType: null, status: 'collected', version: 'up ver.', widthMm: 182, heightMm: 254, depthMm: 24 },
  { section: 'collection', category: 'album', name: 'Dimension: Dilemma', member: null, era: 'Dimension: Dilemma', pcType: null, status: 'collected', version: 'scylla ver.', widthMm: 190, heightMm: 250, depthMm: 26 },
  { section: 'collection', category: 'album', name: 'Manifesto: Day 1', member: null, era: 'Manifesto: Day 1', pcType: null, status: 'collected', version: 'J ver.', widthMm: 200, heightMm: 270, depthMm: 20 },
  { section: 'collection', category: 'album', name: 'Dark Blood', member: null, era: 'Dark Blood', pcType: null, status: 'collected', version: 'ENGENE ver.', widthMm: 130, heightMm: 185, depthMm: 14 },
  { section: 'collection', category: 'album', name: 'Dark Blood', member: null, era: 'Dark Blood', pcType: null, status: 'collected', version: 'half ver.', widthMm: 190, heightMm: 255, depthMm: 22 },
  { section: 'collection', category: 'album', name: 'Orange Blood', member: null, era: 'Orange Blood', pcType: null, status: 'collected', version: 'kalpa ver.', widthMm: 190, heightMm: 250, depthMm: 22 },
  { section: 'collection', category: 'album', name: 'Romance: Untold', member: null, era: 'Romance: Untold', pcType: null, status: 'collected', version: 'daydream ver.', widthMm: 185, heightMm: 250, depthMm: 24 },
  { section: 'collection', category: 'album', name: 'Desire: Unleash', member: null, era: 'Desire: Unleash', pcType: null, status: 'collected', version: 'Weverse Albums ver.', widthMm: 112, heightMm: 150, depthMm: 8 },
  { section: 'collection', category: 'album', name: 'The Sin: Parallel World', member: null, era: 'The Sin: Parallel World', pcType: null, status: 'collected', version: 'night ver.', widthMm: 180, heightMm: 240, depthMm: 20 },
  { section: 'collection', category: 'merch', name: 'fate tour slogan', member: 'Jungwon', era: null, pcType: null, status: 'collected' },
]

export function sampleData(): { items: Item[]; binders: Binder[] } {
  const now = Date.now()
  return {
    binders: [
      { id: 'b-hoon', name: 'Sunghoon POBs', layout: 4, pages: 2, createdAt: now - 2 },
      { id: 'b-dark', name: 'Dark Blood Binder', layout: 9, pages: 1, createdAt: now - 1 },
    ],
    items: seeds.map((seed, i) => ({
      notes: null,
      version: null,
      widthMm: null,
      heightMm: null,
      depthMm: null,
      binderId: null,
      slot: null,
      ...seed,
      section: sectionFor(seed.status),
      id: `sample-${i}`,
      image: art(seed.category, seed.member, seed.era ?? seed.name),
      createdAt: now - i * 60_000,
    })),
  }
}
