import { useState } from 'preact/hooks'
import { MEMBERS, type Member } from '../../shared/constants'
import { ERAS, PC_TYPES } from '../lib/labels'
import { actions } from '../lib/store'
import { close } from '../lib/ui'
import { BinderSelect } from './binder-select'
import { ImagePicker, type ImageExport } from './image-picker'
import { Modal } from './modal'

// a quicker version of the item form for adding lots of photocards in a row
export function Scanner({ binderId: initialBinder }: { binderId?: string }) {
  const [round, setRound] = useState(0)
  const [exporter, setExporter] = useState<ImageExport | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [era, setEra] = useState('')
  const [pcType, setPcType] = useState('album pc')
  const [binderId, setBinderId] = useState(initialBinder ?? '')
  const [saving, setSaving] = useState(false)

  async function save(another: boolean) {
    if (!exporter) return
    setSaving(true)
    try {
      const image = await actions.uploadImage(await exporter())
      await actions.createItem({
        section: 'collection',
        category: 'photocard',
        status: 'collected',
        name: [era, pcType].filter(Boolean).join(' ') || 'photocard',
        member,
        era: era || null,
        pcType: pcType || null,
        image,
        binderId: binderId || null,
      })
      if (another) {
        setExporter(null)
        setRound(round + 1)
      } else close()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="pc scanner ✦" onClose={close} wide>
      <div class="detail">
        <ImagePicker key={round} mode="card" onChange={(fn) => setExporter(() => fn)} />
        <div class="form">
          <div class="field">
            <span>member</span>
            <div class="pills" style={{ flexWrap: 'wrap' }}>
              {MEMBERS.map((m) => (
                <button type="button" class="pill" aria-pressed={member === m} onClick={() => setMember(member === m ? null : m)}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <label class="field">
            <span>era / album</span>
            <input list="scan-eras" value={era} onInput={(e) => setEra(e.currentTarget.value)} placeholder="Dark Blood" />
          </label>
          <div class="field">
            <span>pc type</span>
            <div class="pills" style={{ flexWrap: 'wrap' }}>
              {PC_TYPES.slice(0, 6).map((t) => (
                <button type="button" class="pill" aria-pressed={pcType === t} onClick={() => setPcType(t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <BinderSelect value={binderId} onChange={setBinderId} label="save into" none="collection (no binder)" />
          <div class="row" style={{ justifyContent: 'flex-end' }}>
            <button class="btn" disabled={!exporter || saving} onClick={() => save(true)}>
              save + scan another
            </button>
            <button class="btn solid" disabled={!exporter || saving} onClick={() => save(false)}>
              {saving ? 'saving… ✦' : 'save ✦'}
            </button>
          </div>
        </div>
      </div>
      <datalist id="scan-eras">
        {ERAS.map((e) => (
          <option value={e.name}>
            {e.track} · {e.year}
          </option>
        ))}
      </datalist>
    </Modal>
  )
}
