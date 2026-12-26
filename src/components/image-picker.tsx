import { useEffect, useRef, useState } from 'preact/hooks'
import { cropToCard, encode, loadImage, panLimits, removeBackground, resize, trimTransparent, type Crop } from '../lib/image'

export type ImageExport = () => Promise<Blob>

interface Props {
  current?: string | null
  cropByDefault?: boolean
  onChange: (exporter: ImageExport | null) => void
}

const noCrop: Crop = { zoom: 1, x: 0, y: 0 }
const clamp = (v: number) => Math.max(-1, Math.min(1, v))

export function ImagePicker({ current, cropByDefault = false, onChange }: Props) {
  const [source, setSource] = useState<HTMLCanvasElement | null>(null)
  const [cutout, setCutout] = useState<HTMLCanvasElement | null>(null)
  const [removeBg, setRemoveBg] = useState(true)
  const [crop, setCrop] = useState(cropByDefault)
  const [frame, setFrame] = useState<Crop>(noCrop)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const drag = useRef<{ x: number; y: number; start: Crop } | null>(null)

  async function process(image: HTMLCanvasElement, withBg: boolean) {
    setError(null)
    setBusy('removing background… ✦')
    try {
      const cut = withBg ? await removeBackground(image, (p) => setBusy(`loading the cutout model… ${Math.round(p * 100)}% ✦`)) : image
      setCutout(trimTransparent(cut))
      setFrame(noCrop)
    } catch (err) {
      console.error(err)
      setError('background removal failed, using the original photo')
      setCutout(trimTransparent(image))
    } finally {
      setBusy(null)
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return
    try {
      const image = await loadImage(file)
      setSource(image)
      await process(image, removeBg)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not read that image')
    }
  }

  useEffect(() => {
    if (!cutout || !host.current) return
    const preview = crop ? cropToCard(cutout, frame, 300) : resize(cutout, 400)
    host.current.replaceChildren(preview)
    onChange(() => encode(crop ? cropToCard(cutout, frame) : resize(cutout)))
  }, [cutout, crop, frame])

  function toggleBg(next: boolean) {
    setRemoveBg(next)
    if (source) process(source, next)
  }

  function onPointerDown(e: PointerEvent) {
    if (!crop || !cutout) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, start: frame }
  }

  // pan offsets are normalised to -1..1 of the overflow, so convert screen pixels into that range
  function onPointerMove(e: PointerEvent) {
    if (!drag.current || !cutout || !stage.current) return
    const scale = stage.current.clientWidth / 600
    const { maxX, maxY } = panLimits(cutout, frame.zoom)
    const { start } = drag.current
    setFrame({
      ...frame,
      x: maxX ? clamp(start.x + (e.clientX - drag.current.x) / scale / maxX) : 0,
      y: maxY ? clamp(start.y + (e.clientY - drag.current.y) / scale / maxY) : 0,
    })
  }

  const hasImage = Boolean(cutout || current)

  return (
    <div class="picker">
      <div
        ref={stage}
        class={`picker-stage${crop && cutout ? ' draggable' : ' free'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div ref={host} />
        {!cutout && current && <img src={current} alt="current" />}
        {!hasImage && !busy && <span class="meta">no photo yet ✧</span>}
        {busy && (
          <div class="processing" role="status">
            <span class="spin">✦</span>
            {busy}
          </div>
        )}
      </div>

      <div class="row" style={{ justifyContent: 'center' }}>
        <button type="button" class="btn" onClick={() => camera.current?.click()}>
          take photo
        </button>
        <button type="button" class="btn" onClick={() => upload.current?.click()}>
          upload
        </button>
        {source && (
          <button type="button" class="btn ghost" onClick={() => process(source, removeBg)} disabled={!!busy}>
            retry ↺
          </button>
        )}
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.currentTarget.files?.[0])} />
      <input ref={upload} type="file" accept="image/png,image/jpeg,image/webp,image/heic" hidden onChange={(e) => pick(e.currentTarget.files?.[0])} />

      {source && (
        <div class="row" style={{ justifyContent: 'center', gap: '16px' }}>
          <label class="check">
            <input type="checkbox" checked={removeBg} onChange={(e) => toggleBg(e.currentTarget.checked)} disabled={!!busy} /> remove background
          </label>
          <label class="check">
            <input type="checkbox" checked={crop} onChange={(e) => setCrop(e.currentTarget.checked)} /> crop to 2:3
          </label>
        </div>
      )}
      {crop && cutout && (
        <label class="field">
          <span>zoom · drag the photo to move it</span>
          <input type="range" min="1" max="3" step="0.01" value={frame.zoom} onInput={(e) => setFrame({ ...frame, zoom: Number(e.currentTarget.value) })} />
        </label>
      )}
      {error && <p class="meta">{error}</p>}
    </div>
  )
}
