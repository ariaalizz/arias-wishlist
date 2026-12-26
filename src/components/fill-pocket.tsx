import { actions, collection } from '../lib/store'
import { close, open } from '../lib/ui'
import { Gallery } from './gallery'
import { Modal } from './modal'

export function FillPocket({ binderId, slot }: { binderId: string; slot: number }) {
  const loose = collection.value.filter((i) => !i.binderId && i.category === 'photocard')

  return (
    <Modal title="fill this pocket ✧" onClose={close} wide>
      <div class="row" style={{ marginBottom: '14px' }}>
        <button class="btn" onClick={() => open({ type: 'scanner', binderId })}>
          scan a new pc
        </button>
      </div>
      <Gallery
        items={loose}
        onOpen={async (item) => {
          await actions.place(binderId, item.id, slot)
          close()
        }}
        empty={
          <>
            <span class="big">no loose photocards ✧</span>
            everything is already tucked into a binder
          </>
        }
      />
    </Modal>
  )
}
