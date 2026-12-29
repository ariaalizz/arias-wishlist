import { useState } from 'preact/hooks'
import type { Item } from '../../shared/constants'
import { admin, binders, collection, wishlist } from '../lib/store'
import { open } from '../lib/ui'
import { emptyFilters, applyFilters, Filters } from './filters'
import { Gallery } from './gallery'
import { Sparkle } from './doodles'
import { Shelf } from './shelf'

const onShelf = (i: Item) => i.category === 'album' && i.status === 'collected'

const openItem = (item: Item) => open({ type: 'detail', id: item.id })

export function WishlistView() {
  const [filters, setFilters] = useState(emptyFilters)
  const shown = applyFilters(wishlist.value, filters)

  return (
    <section class="view">
      <Filters value={filters} onChange={setFilters} />
      {admin.value && (
        <div class="row" style={{ marginBottom: '18px' }}>
          <button class="btn solid" onClick={() => open({ type: 'form', section: 'wishlist' })}>
            + add to wishlist
          </button>
        </div>
      )}
      <Gallery
        items={shown}
        onOpen={openItem}
        empty={
          <>
            <span class="big">nothing here yet ✧</span>
            {wishlist.value.length ? 'try a different filter' : 'the wishlist is empty, for now'}
          </>
        }
      />
    </section>
  )
}

export function CollectionView() {
  const [filters, setFilters] = useState(emptyFilters)
  const shown = applyFilters(collection.value.filter((i) => !onShelf(i)), filters)
  const albums = collection.value.filter(onShelf)

  return (
    <section class="view">
      <div class="section-title">
        <h2>binders</h2>
        <Sparkle size={12} />
      </div>
      <div class="shelf">
        {binders.value.map((b) => {
          const count = collection.value.filter((i) => i.binderId === b.id).length
          return (
            <a class="binder-cover" href={`#/binder/${b.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
              <strong>{b.name}</strong>
              <span class="meta">
                {count} {count === 1 ? 'card' : 'cards'} · {b.layout}-pocket
              </span>
            </a>
          )
        })}
        {admin.value && (
          <button class="binder-cover add" onClick={() => open({ type: 'binder' })}>
            + new binder
          </button>
        )}
      </div>
      {!binders.value.length && !admin.value && <p class="empty">no binders yet ✧</p>}

      <div class="section-title">
        <h2>library</h2>
        <small>
          {albums.length} {albums.length === 1 ? 'album' : 'albums'}
        </small>
        {admin.value && (
          <button class="btn ghost" style={{ marginLeft: 'auto' }} onClick={() => open({ type: 'form', section: 'collection', category: 'album' })}>
            + add album
          </button>
        )}
      </div>
      {albums.length ? <Shelf albums={albums} /> : <p class="empty">the shelf is empty for now ✧</p>}

      <div class="section-title">
        <h2>everything</h2>
        <small>{collection.value.length - albums.length} items</small>
      </div>
      <Filters value={filters} onChange={setFilters} withStatus />
      {admin.value && (
        <div class="row" style={{ marginBottom: '18px' }}>
          <button class="btn solid" onClick={() => open({ type: 'scanner' })}>
            ✦ pc scanner
          </button>
          <button class="btn" onClick={() => open({ type: 'form', section: 'collection' })}>
            + add item
          </button>
        </div>
      )}
      <Gallery
        items={shown}
        onOpen={openItem}
        showStatus
        empty={
          <>
            <span class="big">an empty pocket ✧</span>
            {filters.category === 'album' ? 'collected albums live on the shelf above' : collection.value.length ? 'try a different filter' : 'the collection starts here'}
          </>
        }
      />
    </section>
  )
}
