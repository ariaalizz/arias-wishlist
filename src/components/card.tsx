import type { Item } from '../../shared/constants'
import { metaLine, statusLabel } from '../lib/labels'
import { Photo } from './photo'

export function Card({ item, onOpen, showStatus }: { item: Item; onOpen: (item: Item) => void; showStatus?: boolean }) {
  return (
    <button class="card" onClick={() => onOpen(item)}>
      <div class="frame">
        <Photo src={item.image} alt={item.name} />
      </div>
      <h3>{item.name}</h3>
      <p class="meta">{metaLine(item)}</p>
      {showStatus && <span class={`tag ${item.status}`}>{statusLabel[item.status]}</span>}
    </button>
  )
}
