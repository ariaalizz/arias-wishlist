import { useEffect, useRef, useState } from 'preact/hooks'
import type { Item } from '../../shared/constants'
import { ERAS } from '../lib/labels'
import { open as openModal } from '../lib/ui'

// photobook-ish fallback for albums nobody has measured yet
const DEFAULT_SIZE = { w: 190, h: 260, d: 22 }
const colors = new Map<string, Promise<string | null>>()

// average colour of a tiny copy of the cover, so each spine matches its album
function coverColor(src: string) {
  if (!colors.has(src)) {
    colors.set(
      src,
      new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          const c = document.createElement('canvas')
          c.width = c.height = 12
          const ctx = c.getContext('2d', { willReadFrequently: true })!
          ctx.drawImage(img, 0, 0, 12, 12)
          const { data } = ctx.getImageData(0, 0, 12, 12)
          let r = 0, g = 0, b = 0, n = 0
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 128) continue
            r += data[i]
            g += data[i + 1]
            b += data[i + 2]
            n++
          }
          resolve(n ? `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})` : null)
        }
        img.onerror = () => resolve(null)
        img.src = src
      }),
    )
  }
  return colors.get(src)!
}

function inkFor(color: string | null) {
  if (!color) return 'var(--ink)'
  const [r, g, b] = color.match(/\d+/g)!.map(Number)
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? 'var(--ink)' : '#fff'
}

const eraIndex = (era: string | null) => {
  const i = ERAS.findIndex((e) => e.name.toLowerCase() === era?.trim().toLowerCase())
  return i < 0 ? ERAS.length : i
}

const canHover = typeof matchMedia !== 'undefined' && matchMedia('(hover: hover)').matches

function Book({ album, open, onToggle }: { album: Item; open: boolean; onToggle: (open: boolean) => void }) {
  const [color, setColor] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const w = album.widthMm ?? DEFAULT_SIZE.w
  const h = album.heightMm ?? DEFAULT_SIZE.h
  const d = album.depthMm ?? DEFAULT_SIZE.d
  const title = album.era ?? album.name

  useEffect(() => {
    if (album.image) coverColor(album.image).then(setColor)
  }, [album.image])

  useEffect(() => {
    if (open) setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }), 250)
  }, [open])

  return (
    <div
      ref={ref}
      class={`album${open ? ' open' : ''}`}
      style={{ '--w': w, '--h': h, '--d': d }}
      onMouseEnter={() => canHover && onToggle(true)}
    >
      <button
        class="spine"
        style={{ background: color ?? 'var(--card)', color: inkFor(color) }}
        onClick={() => onToggle(!open)}
        aria-label={`${title}${album.version ? `, ${album.version}` : ''}`}
        aria-expanded={open}
      >
        <span>
          {title}
          {album.version && <small> · {album.version}</small>}
        </span>
      </button>
      <button class="face" onClick={() => openModal({ type: 'detail', id: album.id })} tabIndex={open ? 0 : -1} aria-label={`open ${album.name}`}>
        {album.image ? <img src={album.image} alt="" loading="lazy" decoding="async" /> : <span class="hint">✧</span>}
      </button>
      <div class="album-info" aria-hidden={!open}>
        <strong>{album.name}</strong>
        {album.version && <span>{album.version}</span>}
        <span class="meta">
          {[album.era, album.member ?? 'group'].filter(Boolean).join(' · ')}
        </span>
        <span class="meta">
          {w} × {h} × {d} mm
        </span>
      </div>
    </div>
  )
}

export function Shelf({ albums }: { albums: Item[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const sorted = [...albums].sort(
    (a, b) => eraIndex(a.era) - eraIndex(b.era) || (a.version ?? '').localeCompare(b.version ?? '') || a.createdAt - b.createdAt,
  )

  return (
    <div class="library" onMouseLeave={() => canHover && setOpenId(null)}>
      <div class="albums">
        {sorted.map((album) => (
          <Book key={album.id} album={album} open={openId === album.id} onToggle={(o) => setOpenId(o ? album.id : null)} />
        ))}
      </div>
    </div>
  )
}
