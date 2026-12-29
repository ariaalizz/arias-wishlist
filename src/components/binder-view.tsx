import { useEffect, useState } from 'preact/hooks'
import type { Item } from '../../shared/constants'
import { actions, admin, binders, collection } from '../lib/store'
import { open, openBinderPage } from '../lib/ui'
import { Bow, Sparkle } from './doodles'

export function BinderView({ id }: { id: string }) {
  const binder = binders.value.find((b) => b.id === id)
  const [page, setPage] = useState(0)
  const [flip, setFlip] = useState<'next' | 'prev' | ''>('')
  const [picked, setPicked] = useState<Item | null>(null)
  const cards = collection.value.filter((i) => i.binderId === id)
  const layout = binder?.layout ?? 1
  const lastSlot = Math.max(-1, ...cards.map((c) => c.slot!))
  const pages = Math.max(binder?.pages ?? 1, Math.ceil((lastSlot + 1) / layout), 1)
  const current = Math.min(page, pages - 1)

  useEffect(() => {
    openBinderPage.value = { binderId: id, from: current * layout }
    return () => (openBinderPage.value = null)
  }, [id, current, layout])

  if (!binder) {
    return (
      <div class="empty view">
        <span class="big">binder not found ✧</span>
        <a href="#/collection">back to the collection</a>
      </div>
    )
  }

  const bySlot = new Map(cards.map((c) => [c.slot!, c]))
  const pageEmpty = !cards.some((c) => Math.floor(c.slot! / binder.layout) === current)

  function turn(delta: number) {
    setFlip(delta > 0 ? 'next' : 'prev')
    setPage(Math.max(0, Math.min(pages - 1, current + delta)))
  }

  async function tap(slot: number) {
    const card = bySlot.get(slot)
    if (!admin.value) return card && open({ type: 'detail', id: card.id })
    if (picked) {
      setPicked(null)
      if (picked.id === card?.id) return open({ type: 'detail', id: card.id })
      return actions.place(binder!.id, picked.id, slot)
    }
    if (card) setPicked(card)
    else open({ type: 'fill', binderId: binder!.id, slot })
  }

  async function addPage() {
    await actions.addPage(binder!.id, current)
    setFlip('next')
    setPage(current + 1)
  }

  async function removePage() {
    await actions.removePage(binder!.id, current)
    setFlip('prev')
    setPage(Math.max(0, current - 1))
  }

  const slots = Array.from({ length: binder.layout }, (_, i) => current * binder.layout + i)

  return (
    <section class="view">
      <div class="binder-head">
        <div class="row">
          <a href="#/collection" class="btn ghost">
            ← binders
          </a>
          <h2>{binder.name}</h2>
          <Bow />
        </div>
        {admin.value && (
          <div class="row">
            <button class="btn" onClick={() => open({ type: 'scanner', binderId: binder.id })}>
              ✦ scan into binder
            </button>
            <button class="btn ghost" onClick={() => open({ type: 'binder', id: binder.id })}>
              settings
            </button>
          </div>
        )}
      </div>

      <p class="move-hint">
        {admin.value &&
          (picked ? (
            <>
              moving <b>{picked.name}</b> · tap a pocket to drop it ·{' '}
              <button class="btn ghost" style={{ padding: 0 }} onClick={() => setPicked(null)}>
                cancel
              </button>
            </>
          ) : (
            'tap a card to move it (twice for details) or an empty pocket to fill it'
          ))}
      </p>

      <div class="book">
        <div key={current} class={`page${flip ? ` flip-${flip}` : ''}`}>
          <div class={`pockets l${binder.layout}`}>
            {slots.map((slot) => {
              const card = bySlot.get(slot)
              return (
                <button
                  class={`pocket${picked?.id === card?.id && card ? ' picked' : ''}${picked && !card ? ' target' : ''}`}
                  onClick={() => tap(slot)}
                  aria-label={card ? card.name : 'empty pocket'}
                >
                  {card?.image ? <img src={card.image} alt={card.name} loading="lazy" decoding="async" /> : card ? <span class="hint">✦</span> : <span class="hint">{admin.value ? '+' : '✧'}</span>}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div class="pager">
        <button class="btn" onClick={() => turn(-1)} disabled={current === 0} aria-label="previous page">
          ←
        </button>
        <span>
          <Sparkle size={9} /> page {current + 1} / {pages} <Sparkle size={9} />
        </span>
        <button class="btn" onClick={() => turn(1)} disabled={current >= pages - 1} aria-label="next page">
          →
        </button>
      </div>
      {admin.value && (
        <div class="pager">
          <button class="btn ghost" onClick={addPage}>
            + add page after this one
          </button>
          {pages > 1 && pageEmpty && (
            <button class="btn ghost" onClick={removePage}>
              remove this page
            </button>
          )}
        </div>
      )}
    </section>
  )
}
