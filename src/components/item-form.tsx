import { useState } from 'preact/hooks'
import { CATEGORIES, MEMBERS, STATUSES, sectionFor, type Category, type Item, type Member, type Section, type Status } from '../../shared/constants'
import { actions, binders } from '../lib/store'
import { close } from '../lib/ui'
import { ALBUM_FORMATS, ERAS, PC_TYPES, VERSIONS, categoryLabel, statusLabel } from '../lib/labels'
import { BinderSelect } from './binder-select'
import { ImagePicker, type ImageExport } from './image-picker'
import { Modal } from './modal'

export function ItemForm({ item, section, category: initialCategory }: { item?: Item; section: Section; category?: Category }) {
  const [category, setCategory] = useState<Category>(item?.category ?? initialCategory ?? 'photocard')
  const [name, setName] = useState(item?.name ?? '')
  const [member, setMember] = useState<Member | ''>(item?.member ?? '')
  const [era, setEra] = useState(item?.era ?? '')
  const [pcType, setPcType] = useState(item?.pcType ?? '')
  const [version, setVersion] = useState(item?.version ?? '')
  const [size, setSize] = useState([item?.widthMm, item?.heightMm, item?.depthMm].map((n) => (n ? String(n) : '')))
  const [status, setStatus] = useState<Status>(item?.status ?? (section === 'collection' ? 'collected' : 'wishlist'))
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [binderId, setBinderId] = useState(item?.binderId ?? '')
  const [exporter, setExporter] = useState<ImageExport | null>(null)
  const [saving, setSaving] = useState(false)

  const canBind = status === 'collected'

  async function save(e: Event) {
    e.preventDefault()
    setSaving(true)
    try {
      const image = exporter ? await actions.uploadImage(await exporter()) : (item?.image ?? null)
      const input = {
        section: sectionFor(status),
        category,
        name,
        member: member || null,
        era: era || null,
        pcType: category === 'photocard' ? pcType || null : null,
        version: category === 'album' ? version || null : null,
        ...(category === 'album'
          ? { widthMm: Number(size[0]) || null, heightMm: Number(size[1]) || null, depthMm: Number(size[2]) || null }
          : { widthMm: null, heightMm: null, depthMm: null }),
        status,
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
        <ImagePicker
          current={item?.image}
          mode={category === 'merch' ? 'cutout' : 'card'}
          shape={category === 'album' ? 'cover' : 'card'}
          onChange={(fn) => setExporter(() => fn)}
        />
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
          {category === 'album' && (
            <>
              <label class="field">
                <span>version</span>
                <input list="versions" maxLength={80} value={version} onInput={(e) => setVersion(e.currentTarget.value)} placeholder="night ver., ENGENE ver.…" />
              </label>
              <div class="field">
                <span>size in mm · pick a format, or measure it for a perfect shelf</span>
                <div class="pills" style={{ flexWrap: 'wrap' }}>
                  {ALBUM_FORMATS.map((f) => (
                    <button type="button" class="pill" aria-pressed={f.size.join() === size.join()} onClick={() => setSize(f.size.map(String))}>
                      {f.label}
                    </button>
                  ))}
                </div>
                <div class="three">
                  {['width', 'height', 'thickness'].map((label, i) => (
                    <label class="field">
                      <span>{label}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={600}
                        value={size[i]}
                        onInput={(e) => setSize(size.map((v, k) => (k === i ? e.currentTarget.value : v)))}
                      />
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
          <label class="field">
            <span>status</span>
            <select value={status} onChange={(e) => setStatus(e.currentTarget.value as Status)}>
              {STATUSES.map((s) => (
                <option value={s}>{statusLabel[s]}</option>
              ))}
            </select>
          </label>
          {status !== 'wishlist' && section === 'wishlist' && !item && <p class="meta">this will go straight into your collection ✦</p>}
          {canBind && binders.value.length > 0 && <BinderSelect value={binderId} onChange={setBinderId} label="binder" none="no binder (loose)" />}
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
          <option value={e.name}>
            {e.track} · {e.year}
          </option>
        ))}
      </datalist>
      <datalist id="versions">
        {VERSIONS.map((v) => (
          <option value={v} />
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
