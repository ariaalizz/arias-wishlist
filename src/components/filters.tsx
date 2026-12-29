import { MEMBERS, STATUSES, type Category, type Item, type Member, type Status } from '../../shared/constants'
import { categoryTabs, statusLabel } from '../lib/labels'

export interface FilterState {
  category: Category | 'all'
  member: Member | null
  status: Status | null
  query: string
}

export const emptyFilters: FilterState = { category: 'all', member: null, status: null, query: '' }

export function applyFilters(items: Item[], f: FilterState) {
  const q = f.query.trim().toLowerCase()
  return items.filter(
    (i) =>
      (f.category === 'all' || i.category === f.category) &&
      (!f.member || i.member === f.member) &&
      (!f.status || i.status === f.status) &&
      (!q || [i.name, i.era, i.pcType, i.notes].some((v) => v?.toLowerCase().includes(q))),
  )
}

interface Props {
  value: FilterState
  onChange: (next: FilterState) => void
  withStatus?: boolean
}

export function Filters({ value, onChange, withStatus }: Props) {
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch })

  return (
    <div class="toolbar">
      <div class="row">
        <div class="pills" role="group" aria-label="category">
          {categoryTabs.map((tab) => (
            <button class="pill" aria-pressed={value.category === tab.value} onClick={() => set({ category: tab.value })}>
              {tab.label}
            </button>
          ))}
        </div>
        <label class="search">
          <span class="sr-only">search</span>
          <input
            type="search"
            placeholder="search name, era or album…"
            value={value.query}
            onInput={(e) => set({ query: e.currentTarget.value })}
          />
        </label>
      </div>
      <div class="pills" role="group" aria-label="member">
        {MEMBERS.map((m) => (
          <button class="pill" aria-pressed={value.member === m} onClick={() => set({ member: value.member === m ? null : m })}>
            {m}
          </button>
        ))}
      </div>
      {withStatus && (
        <div class="pills" role="group" aria-label="status">
          {STATUSES.filter((s) => s !== 'wishlist').map((s) => (
            <button class="pill" aria-pressed={value.status === s} onClick={() => set({ status: value.status === s ? null : s })}>
              {statusLabel[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
