import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { detectCard, warpCard, type Quad, type Shape } from '../lib/card'
import { cropToCard, encode, loadImage, panLimits, removeBackground, resize, trimTransparent, type Crop } from '../lib/image'

export type ImageExport = () => Promise<Blob>
export type PickerMode = 'card' | 'cutout' | 'original'

interface Props {
  current?: string | null
  mode?: PickerMode
  shape?: Shape
  onChange: (exporter: ImageExport | null) => void
}

const MODES: { value: PickerMode; label: string; hint: string }[] = [
  { value: 'card', label: 'flatten ✦', hint: 'finds the edges and straightens it' },
  { value: 'cutout', label: 'cutout', hint: 'removes the background around the item' },
  { value: 'original', label: 'original', hint: 'keeps the photo as it is' },
]

const noCrop: Crop = { zoom: 1, x: 0, y: 0 }
const clamp = (v: number) => Math.max(-1, Math.min(1, v))

function CornerEditor({ source, quad, onChange }: { source: HTMLCanvasElement; quad: Quad; onChange: (q: Quad) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const dragging = useRef<number | null>(null)
  const src = useMemo(() => source.toDataURL('image/jpeg', 0.85), [source])
  const r = Math.max(source.width, source.height) * 0.035

  function move(e: PointerEvent) {
    const k = dragging.current
    if (k === null || !svg.current) return
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM()!.inverse())
    const next = [...quad] as Quad
    next[k] = { x: Math.max(0, Math.min(source.width, point.x)), y: Math.max(0, Math.min(source.height, point.y)) }
    onChange(next)
  }

  return (
    <div class="corner-editor" style={{ aspectRatio: `${source.width} / ${source.height}` }}>
      <img src={src} alt="" />
      <svg
        ref={svg}
        viewBox={`0 0 ${source.width} ${source.height}`}
        onPointerMove={move}
        onPointerUp={() => (dragging.current = null)}
        onPointerCancel={() => (dragging.current = null)}
      >
        <polygon points={quad.map((p) => `${p.x},${p.y}`).join(' ')} />
        {quad.map((p, k) => (
          <circle
            cx={p.x}
            cy={p.y}
            r={r}
            onPointerDown={(e) => {
              svg.current?.setPointerCapture(e.pointerId)
              dragging.current = k
            }}
          />
        ))}
      </svg>
    </div>
  )
}

export function ImagePicker({ current, mode: initialMode = 'card', shape = 'card', onChange }: Props) {
  const [source, setSource] = useState<HTMLCanvasElement | null>(null)
  const [mode, setMode] = useState<PickerMode>(initialMode)
  const [quad, setQuad] = useState<Quad | null>(null)
  const [cutout, setCutout] = useState<HTMLCanvasElement | null>(null)
  const [crop, setCrop] = useState(true)
  const [frame, setFrame] = useState<Crop>(noCrop)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const drag = useRef<{ x: number; y: number; start: Crop } | null>(null)

  useEffect(() => {
    if (!source) setMode(initialMode)
  }, [initialMode])

  const plain = useMemo(() => (source ? trimTransparent(source) : null), [source])
  const free = mode === 'original' ? plain : cutout

  async function runCutout(image: HTMLCanvasElement) {
    setError(null)
    setBusy('removing background… ✦')
    try {
      const cut = await removeBackground(image, (p) => setBusy(`loading the cutout model… ${Math.round(p * 100)}% ✦`))
      setCutout(trimTransparent(cut))
    } catch (err) {
      console.error(err)
      setError('background removal failed, showing the original photo')
      setMode('original')
    } finally {
      setBusy(null)
    }
  }

  function choose(next: PickerMode, image = source) {
    setMode(next)
    setEditing(false)
    setFrame(noCrop)
    if (image && next === 'cutout' && (!cutout || image !== source)) runCutout(image)
  }

  async function pick(file: File | undefined) {
    if (!file) return
    setError(null)
    try {
      const image = await loadImage(file)
      setSource(image)
      setCutout(null)
      setQuad(detectCard(image))
      choose(mode, image)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not read that image')
    }
  }

  useEffect(() => {
    if (!host.current) return
    if (!source || editing || busy) return host.current.replaceChildren()
    if (mode === 'card' && quad) {
      host.current.replaceChildren(warpCard(source, quad, 450, shape))
      onChange(() => encode(warpCard(source, quad, 900, shape)))
    } else if (free) {
      host.current.replaceChildren(crop ? cropToCard(free, frame, 300) : resize(free, 400))
      onChange(() => encode(crop ? cropToCard(free, frame) : resize(free)))
    }
  }, [source, mode, quad, free, crop, frame, editing, busy, shape])

  function onPointerDown(e: PointerEvent) {
    if (mode === 'card' || !crop || !free) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, start: frame }
  }

  // pan offsets are normalised to -1..1 of the overflow, so convert screen pixels into that range
  function onPointerMove(e: PointerEvent) {
    if (!drag.current || !free || !stage.current) return
    const scale = stage.current.clientWidth / 600
    const { maxX, maxY } = panLimits(free, frame.zoom)
    const { start } = drag.current
    setFrame({
      ...frame,
      x: maxX ? clamp(start.x + (e.clientX - drag.current.x) / scale / maxX) : 0,
      y: maxY ? clamp(start.y + (e.clientY - drag.current.y) / scale / maxY) : 0,
    })
  }

  const panning = mode !== 'card' && crop && free && !editing

  return (
    <div class="picker">
      {editing && source && quad ? (
        <CornerEditor source={source} quad={quad} onChange={setQuad} />
      ) : (
        <div
          ref={stage}
          class={`picker-stage${panning ? ' draggable' : ''}${(mode === 'card' && shape === 'card') || (mode !== 'card' && crop && free) ? '' : ' free'}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <div ref={host} />
          {!source && current && <img src={current} alt="current" />}
          {!source && !current && <span class="meta">no photo yet ✧</span>}
          {busy && (
            <div class="processing" role="status">
              <span class="spin">✦</span>
              {busy}
            </div>
          )}
        </div>
      )}

      <div class="row" style={{ justifyContent: 'center' }}>
        <button type="button" class="btn" onClick={() => camera.current?.click()}>
          take photo
        </button>
        <button type="button" class="btn" onClick={() => upload.current?.click()}>
          upload
        </button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.currentTarget.files?.[0])} />
      <input ref={upload} type="file" accept="image/png,image/jpeg,image/webp,image/heic" hidden onChange={(e) => pick(e.currentTarget.files?.[0])} />

      {source && (
        <>
          <div class="pills" role="group" aria-label="photo mode" style={{ justifyContent: 'center' }}>
            {MODES.map((m) => (
              <button type="button" class="pill" title={m.hint} aria-pressed={mode === m.value} disabled={!!busy} onClick={() => choose(m.value)}>
                {m.label}
              </button>
            ))}
          </div>

          {mode === 'card' && (
            <div class="row" style={{ justifyContent: 'center' }}>
              {editing ? (
                <>
                  <span class="meta">drag the dots onto the card's corners</span>
                  <button type="button" class="btn solid" onClick={() => setEditing(false)}>
                    done ✦
                  </button>
                </>
              ) : (
                <>
                  <button type="button" class="btn ghost" onClick={() => setEditing(true)}>
                    adjust corners
                  </button>
                  <button type="button" class="btn ghost" onClick={() => setQuad(detectCard(source))}>
                    re-detect ↺
                  </button>
                </>
              )}
            </div>
          )}

          {mode !== 'card' && (
            <div class="row" style={{ justifyContent: 'center', gap: '16px' }}>
              <label class="check">
                <input type="checkbox" checked={crop} onChange={(e) => setCrop(e.currentTarget.checked)} /> crop to 2:3
              </label>
              {mode === 'cutout' && (
                <button type="button" class="btn ghost" onClick={() => runCutout(source)} disabled={!!busy}>
                  retry ↺
                </button>
              )}
            </div>
          )}
          {mode !== 'card' && crop && free && (
            <label class="field">
              <span>zoom · drag the photo to move it</span>
              <input type="range" min="1" max="3" step="0.01" value={frame.zoom} onInput={(e) => setFrame({ ...frame, zoom: Number(e.currentTarget.value) })} />
            </label>
          )}
        </>
      )}
      {error && <p class="meta">{error}</p>}
    </div>
  )
}
