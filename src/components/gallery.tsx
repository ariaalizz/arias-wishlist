import type { ComponentChildren } from 'preact'
import type { Item } from '../../shared/constants'
import { Card } from './card'

interface Props {
  items: Item[]
  onOpen: (item: Item) => void
  showStatus?: boolean
  empty: ComponentChildren
}

export function Gallery({ items, onOpen, showStatus, empty }: Props) {
  if (!items.length) return <div class="empty">{empty}</div>
  return (
    <div class="grid">
      {items.map((item) => (
        <Card key={item.id} item={item} onOpen={onOpen} showStatus={showStatus} />
      ))}
    </div>
  )
}
