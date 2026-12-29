import { Fragment } from 'preact'
import { useState } from 'preact/hooks'
import { STATUSES, type Status } from '../../shared/constants'
import { categoryLabel, statusLabel } from '../lib/labels'
import { actions, admin, binders, items, notify } from '../lib/store'
import { close, open } from '../lib/ui'
import { BinderSelect } from './binder-select'
import { Modal } from './modal'
import { Photo } from './photo'

export function ItemDetail({ id }: { id: string }) {
  const item = items.value.find((i) => i.id === id)
  const [offerBinder, setOfferBinder] = useState(false)
  const [binderId, setBinderId] = useState(binders.value[0]?.id ?? '')
  if (!item) return null

  const binder = binders.value.find((b) => b.id === item.binderId)
  const canBind = item.status === 'collected' && !item.binderId && binders.value.length > 0

  async function setStatus(status: Status) {
    const wasWishlisted = item!.section === 'wishlist'
    await actions.updateItem(item!.id, { status })
    setOfferBinder(status === 'collected')
    if (wasWishlisted && status !== 'wishlist') notify('moved to your collection ✦')
  }

  async function moveToBinder() {
    await actions.place(binderId, item!.id)
    close()
  }

  async function remove() {
    if (!confirm(`delete "${item!.name}"?`)) return
    await actions.deleteItem(item!.id)
    close()
  }

  const facts: [string, string | null][] = [
    ['category', categoryLabel[item.category]],
    ['member', item.member ?? 'group'],
    ['era', item.era],
    ['pc type', item.pcType],
    ['version', item.version],
    ['size', item.widthMm && item.heightMm ? `${item.widthMm} × ${item.heightMm}${item.depthMm ? ` × ${item.depthMm}` : ''} mm` : null],
    ['status', statusLabel[item.status]],
    ['binder', binder ? `${binder.name} · page ${Math.floor(item.slot! / binder.layout) + 1}` : null],
    ['notes', item.notes],
  ]

  return (
    <Modal title={item.name} onClose={close} wide>
      <div class="detail">
        <div class="frame" style={item.category === 'album' && item.widthMm && item.heightMm ? { aspectRatio: `${item.widthMm} / ${item.heightMm}` } : undefined}>
          <Photo src={item.image} alt={item.name} />
        </div>
        <div>
          <dl class="facts">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <Fragment key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </Fragment>
              ))}
          </dl>

          {admin.value && (
            <div class="pills" role="group" aria-label="status">
              {STATUSES.map((s) => (
                <button class="pill" aria-pressed={item.status === s} onClick={() => setStatus(s)}>
                  {statusLabel[s]}
                </button>
              ))}
            </div>
          )}

          {admin.value && canBind && (offerBinder || item.category === 'photocard') && (
            <div class="callout">
              <span>{offerBinder ? 'collected ✦ put it in a binder?' : 'put it in a binder?'}</span>
              <BinderSelect value={binderId} onChange={setBinderId} none="pick a binder" />
              <div class="row">
                <button class="btn solid" onClick={moveToBinder} disabled={!binderId}>
                  put it in ✦
                </button>
                {offerBinder && (
                  <button class="btn ghost" onClick={() => setOfferBinder(false)}>
                    not now
                  </button>
                )}
              </div>
            </div>
          )}

          {admin.value && (
            <div class="row" style={{ marginTop: '16px' }}>
              <button class="btn" onClick={() => open({ type: 'form', item, section: item.section })}>
                edit
              </button>
              {item.binderId && (
                <button class="btn" onClick={() => actions.unplace(item.binderId!, item.id)}>
                  take out of binder
                </button>
              )}
              <button class="btn danger" onClick={remove}>
                delete
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
