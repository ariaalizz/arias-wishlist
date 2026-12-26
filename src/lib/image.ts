const OUTPUT_WIDTH = 600
const WORK_SIZE = 1600

function canvas(width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(width))
  c.height = Math.max(1, Math.round(height))
  return c
}

function context(c: HTMLCanvasElement) {
  return c.getContext('2d', { willReadFrequently: true })!
}

// phone photos can be 4000px+, which makes bg removal crawl on an iphone, so shrink first
export async function loadImage(file: Blob) {
  if (!file.type.startsWith('image/')) throw new Error('that file is not an image')
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, WORK_SIZE / Math.max(bitmap.width, bitmap.height))
  const out = canvas(bitmap.width * scale, bitmap.height * scale)
  context(out).drawImage(bitmap, 0, 0, out.width, out.height)
  bitmap.close()
  return out
}

export async function removeBackground(source: HTMLCanvasElement, onProgress?: (ratio: number) => void) {
  const { removeBackground } = await import('@imgly/background-removal')
  const blob = await new Promise<Blob>((resolve) => source.toBlob((b) => resolve(b!), 'image/png'))
  const result = await removeBackground(blob, {
    output: { format: 'image/png' },
    progress: (key, current, total) => {
      if (key.startsWith('fetch') && total) onProgress?.(current / total)
    },
  })
  return loadImage(result)
}

// finds the bounding box of pixels that aren't (almost) fully transparent and crops to it.
// the alpha threshold skips the faint halo the segmentation model leaves around edges.
export function trimTransparent(source: HTMLCanvasElement, threshold = 12, padding = 4) {
  const { width, height } = source
  const { data } = context(source).getImageData(0, 0, width, height)
  let top = height, left = width, right = -1, bottom = -1

  for (let y = 0; y < height; y++) {
    const row = y * width * 4
    for (let x = 0; x < width; x++) {
      if (data[row + x * 4 + 3] > threshold) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        bottom = y
      }
    }
  }

  if (right < 0) return source
  left = Math.max(0, left - padding)
  top = Math.max(0, top - padding)
  right = Math.min(width - 1, right + padding)
  bottom = Math.min(height - 1, bottom + padding)
  if (left === 0 && top === 0 && right === width - 1 && bottom === height - 1) return source

  const out = canvas(right - left + 1, bottom - top + 1)
  context(out).drawImage(source, left, top, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

export interface Crop {
  zoom: number
  x: number
  y: number
}

// renders the image into a 2:3 frame. zoom 1 = the whole image fits; x/y are pan offsets in -1..1
export function cropToCard(source: HTMLCanvasElement, crop: Crop, width = OUTPUT_WIDTH) {
  const out = canvas(width, width * 1.5)
  const fit = Math.min(out.width / source.width, out.height / source.height) * crop.zoom
  const w = source.width * fit
  const h = source.height * fit
  const maxX = Math.abs(w - out.width) / 2
  const maxY = Math.abs(h - out.height) / 2
  const ctx = context(out)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, (out.width - w) / 2 + crop.x * maxX, (out.height - h) / 2 + crop.y * maxY, w, h)
  return out
}

export function resize(source: HTMLCanvasElement, width = OUTPUT_WIDTH) {
  if (source.width <= width) return source
  const out = canvas(width, (source.height / source.width) * width)
  const ctx = context(out)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, out.width, out.height)
  return out
}

// older safari can't encode webp and silently hands back a png instead, which still keeps transparency
export function encode(source: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    source.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('could not encode image'))), 'image/webp', 0.84),
  )
}

export function panLimits(source: HTMLCanvasElement, zoom: number, width = OUTPUT_WIDTH) {
  const height = width * 1.5
  const fit = Math.min(width / source.width, height / source.height) * zoom
  return { maxX: Math.abs(source.width * fit - width) / 2, maxY: Math.abs(source.height * fit - height) / 2 }
}
