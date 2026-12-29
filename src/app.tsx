import { useEffect, useState } from 'preact/hooks'
import { BinderForm } from './components/binder-form'
import { BinderView } from './components/binder-view'
import { DoodleRow, Sparkle } from './components/doodles'
import { FillPocket } from './components/fill-pocket'
import { ItemDetail } from './components/item-detail'
import { ItemForm } from './components/item-form'
import { Login } from './components/login'
import { Scanner } from './components/scanner'
import { CollectionView, WishlistView } from './components/views'
import { admin, boot, collection, demo, loaded, toast, wishlist } from './lib/store'
import { modal, open } from './lib/ui'

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '').split('/')
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])
  return route
}

function Modals() {
  const m = modal.value
  if (!m) return null
  if (m.type === 'detail') return <ItemDetail key={m.id} id={m.id} />
  if (m.type === 'form') return <ItemForm item={m.item} section={m.section} category={m.category} />
  if (m.type === 'scanner') return <Scanner binderId={m.binderId} />
  if (m.type === 'binder') return <BinderForm id={m.id} />
  if (m.type === 'fill') return <FillPocket binderId={m.binderId} slot={m.slot} />
  return <Login />
}

export function App() {
  const [section, binderId] = useRoute()
  useEffect(() => void boot(), [])

  const inCollection = section === 'collection' || section === 'binder'

  return (
    <div class="shell">
      <header class="masthead">
        <DoodleRow />
        <h1>
          <span class="spark">✦</span>
          {inCollection ? 'collection' : 'wishlist'}
          <span class="spark">✧</span>
        </h1>
        <p>enhypen photocards, albums &amp; merch</p>
        <div class="counter" aria-label="totals">
          <span>
            wishlist <b>{wishlist.value.length}</b>
          </span>
          <span>✧</span>
          <span>
            collection <b>{collection.value.length}</b>
          </span>
          {demo.value && <span class="badge">demo data</span>}
        </div>
      </header>

      <nav class="nav">
        <a href="#/wishlist" aria-current={!inCollection ? 'page' : undefined}>
          wishlist
        </a>
        <a href="#/collection" aria-current={inCollection ? 'page' : undefined}>
          my collection
        </a>
      </nav>
      <div class="wave" aria-hidden="true" />

      <main>
        {!loaded.value ? (
          <div class="empty">
            <span class="big">
              <Sparkle size={20} />
            </span>
            loading…
          </div>
        ) : section === 'binder' && binderId ? (
          <BinderView key={binderId} id={binderId} />
        ) : inCollection ? (
          <CollectionView />
        ) : (
          <WishlistView />
        )}
      </main>

      <footer class="footer">
        <span>made with ✧ for engenes</span>
        <button onClick={() => open({ type: 'login' })} aria-label={admin.value ? 'admin settings' : 'admin login'}>
          {admin.value ? '✦ admin on' : '✦ admin'}
        </button>
      </footer>

      <Modals />
      {toast.value && (
        <div class="toast" role="status">
          {toast.value}
        </div>
      )}
    </div>
  )
}
