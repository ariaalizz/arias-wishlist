import { useState } from 'preact/hooks'
import { CATEGORIES, MEMBERS, STATUSES, type Category, type Item, type Member, type Section, type Status } from '../../shared/constants'
import { actions } from '../lib/store'
import { close } from '../lib/ui'
import { ERAS, PC_TYPES, categoryLabel, statusLabel } from '../lib/labels'
import { BinderSelect } from './binder-select'
import { ImagePicker, type ImageExport } from './image-picker'
import { Modal } from './modal'

export function ItemForm({ item, section }: { item?: Item; section: Section }) {
  const [category, setCategory] = useState<Category>(item?.category ?? 'photocard')
  const [name, setName] = useState(item?.name ?? '')
  const [member, setMember] = useState<Member | ''>(item?.member ?? '')
  const [era, setEra] = useState(item?.era ?? '')
  const [pcType, setPcType] = useState(item?.pcType ?? '')
  const [status, setStatus] = useState<Status>(item?.status ?? (section === 'collection' ? 'collected' : 'wishlist'))
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [binderId, setBinderId] = useState(item?.binderId ?? '')
  const [exporter, setExporter] = useState<ImageExport | null>(null)
  const [saving, setSaving] = useState(false)

  const inCollection = (item?.section ?? section) === 'collection'
  const canBind = inCollection || status === 'collected'

  async function save(e: Event) {
    e.preventDefault()
    setSaving(true)
    try {
      const image = exporter ? await actions.uploadImage(await exporter()) : (item?.image ?? null)
      const input = {
        section: item?.section ?? section,
        category,
        name,
        member: member || null,
        era: era || null,
        pcType: category === 'photocard' ? pcType || null : null,
        status: inCollection ? 'collected' : status,
        notes: notes || null,
        image,
      } as const
      if (!item) {
        await actions.createItem({ ...input, binderId: canBind && binderId ? binderId : null })
      } else {
        await actions.updateItem(item.id, input)
        if (canBind && binderId && binderId !== item.binderId) await actions.place(binderId, item.id)
      }
      close()
    } catch {
      setSaving(false)
    }
  }

  return (
    <Modal title={item ? 'edit item ✎' : section === 'wishlist' ? 'add to wishlist ✧' : 'add to collection ✦'} onClose={close} wide>
      <form class="form detail" onSubmit={save}>
        <ImagePicker current={item?.image} mode={category === 'photocard' ? 'card' : 'cutout'} onChange={(fn) => setExporter(() => fn)} />
        <div class="form">
          <div class="pills" role="group" aria-label="category">
            {CATEGORIES.map((c) => (
              <button type="button" class="pill" aria-pressed={category === c} onClick={() => setCategory(c)}>
                {categoryLabel[c]}
              </button>
            ))}
          </div>
          <label class="field">
            <span>name</span>
            <input required maxLength={120} value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder="e.g. Dark Blood weverse pob" />
          </label>
          <div class="two">
            <label class="field">
              <span>member</span>
              <select value={member} onChange={(e) => setMember(e.currentTarget.value as Member | '')}>
                <option value="">group / none</option>
                {MEMBERS.map((m) => (
                  <option>{m}</option>
                ))}
              </select>
            </label>
            <label class="field">
              <span>era / album</span>
              <input list="eras" maxLength={120} value={era} onInput={(e) => setEra(e.currentTarget.value)} placeholder="Romance: Untold" />
            </label>
          </div>
          {category === 'photocard' && (
            <label class="field">
              <span>pc type</span>
              <input list="pc-types" maxLength={60} value={pcType} onInput={(e) => setPcType(e.currentTarget.value)} placeholder="pob, lucky draw…" />
            </label>
          )}
          {!inCollection && (
            <label class="field">
              <span>status</span>
              <select value={status} onChange={(e) => setStatus(e.currentTarget.value as Status)}>
                {STATUSES.map((s) => (
                  <option value={s}>{statusLabel[s]}</option>
                ))}
              </select>
            </label>
          )}
          {canBind && (
            <BinderSelect value={binderId} onChange={setBinderId} label={inCollection ? 'binder' : 'collected! move it into a binder?'} none={inCollection ? 'no binder (loose)' : 'not now'} />
          )}
          <label class="field">
            <span>notes</span>
            <textarea maxLength={500} value={notes} onInput={(e) => setNotes(e.currentTarget.value)} placeholder="price, seller, trade details…" />
          </label>
          <div class="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" class="btn ghost" onClick={close}>
              cancel
            </button>
            <button class="btn solid" disabled={saving}>
              {saving ? 'saving… ✦' : 'save ✦'}
            </button>
          </div>
        </div>
      </form>
      <datalist id="eras">
        {ERAS.map((e) => (
          <option value={e} />
        ))}
      </datalist>
      <datalist id="pc-types">
        {PC_TYPES.map((t) => (
          <option value={t} />
        ))}
      </datalist>
    </Modal>
  )
}
