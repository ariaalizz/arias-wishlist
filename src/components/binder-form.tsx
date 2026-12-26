import { useState } from 'preact/hooks'
import { LAYOUTS, type Layout } from '../../shared/constants'
import { actions, binders } from '../lib/store'
import { close } from '../lib/ui'
import { Modal } from './modal'

export function BinderForm({ id }: { id?: string }) {
  const binder = binders.value.find((b) => b.id === id)
  const [name, setName] = useState(binder?.name ?? '')
  const [layout, setLayout] = useState<Layout>(binder?.layout ?? 9)

  async function save(e: Event) {
    e.preventDefault()
    if (binder) await actions.updateBinder(binder.id, { name, layout })
    else await actions.createBinder({ name, layout })
    close()
  }

  async function remove() {
    if (!binder || !confirm(`delete "${binder.name}"? the cards stay in your collection.`)) return
    await actions.deleteBinder(binder.id)
    location.hash = '#/collection'
    close()
  }

  return (
    <Modal title={binder ? 'binder settings' : 'new binder ✦'} onClose={close}>
      <form class="form" onSubmit={save}>
        <label class="field">
          <span>name</span>
          <input required maxLength={60} value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="Sunoo Album PCs" />
        </label>
        <div class="field">
          <span>pockets per page</span>
          <div class="pills">
            {LAYOUTS.map((l) => (
              <button type="button" class="pill" aria-pressed={layout === l} onClick={() => setLayout(l)}>
                {l}-pocket
              </button>
            ))}
          </div>
        </div>
        <div class="row spread">
          {binder ? (
            <button type="button" class="btn danger" onClick={remove}>
              delete binder
            </button>
          ) : (
            <span />
          )}
          <button class="btn solid">save ✦</button>
        </div>
      </form>
    </Modal>
  )
}
