export interface Point {
  x: number
  y: number
}

// corners in source pixels, clockwise from top-left
export type Quad = [Point, Point, Point, Point]

const DETECT_SIZE = 360
// how different two neighbouring (blurred) pixels can be and still count as the same background.
// low enough to stop at a card's edge, high enough to walk across a shadow or a wood grain.
const STEP = 9
// how far the flood may drift from the colour it has been following. a soft, blurry card edge
// is a ramp of small steps, so without this the flood would creep across it into the card.
const DRIFT = 26
const ADAPT = 0.06
const CORNER_RADIUS = 0.05

function boxBlur(src: Float32Array, w: number, h: number) {
  const out = new Float32Array(src.length)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy
          if (yy < 0 || yy >= h) continue
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx
            if (xx < 0 || xx >= w) continue
            sum += src[(yy * w + xx) * 3 + c]
            n++
          }
        }
        out[(y * w + x) * 3 + c] = sum / n
      }
    }
  }
  return out
}

function fullQuad(w: number, h: number): Quad {
  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ]
}

// total least squares line through points, as a point + unit direction
function fitLine(points: Point[]) {
  const n = points.length
  const mx = points.reduce((s, p) => s + p.x, 0) / n
  const my = points.reduce((s, p) => s + p.y, 0) / n
  let sxx = 0, sxy = 0, syy = 0
  for (const p of points) {
    sxx += (p.x - mx) ** 2
    sxy += (p.x - mx) * (p.y - my)
    syy += (p.y - my) ** 2
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  return { x: mx, y: my, dx: Math.cos(angle), dy: Math.sin(angle) }
}

function intersect(a: ReturnType<typeof fitLine>, b: ReturnType<typeof fitLine>): Point | null {
  const det = a.dx * b.dy - a.dy * b.dx
  if (Math.abs(det) < 1e-6) return null
  const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / det
  return { x: a.x + t * a.dx, y: a.y + t * a.dy }
}

// finds the card by flooding the background in from the photo's edges, then fitting
// straight lines to the four sides of whatever big blob is left.
export function detectCard(source: HTMLCanvasElement): Quad {
  const scale = Math.min(1, DETECT_SIZE / Math.max(source.width, source.height))
  const w = Math.max(1, Math.round(source.width * scale))
  const h = Math.max(1, Math.round(source.height * scale))
  const small = document.createElement('canvas')
  small.width = w
  small.height = h
  const ctx = small.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(source, 0, 0, w, h)
  const rgba = ctx.getImageData(0, 0, w, h).data

  let rgb = new Float32Array(w * h * 3)
  for (let i = 0; i < w * h; i++) {
    rgb[i * 3] = rgba[i * 4]
    rgb[i * 3 + 1] = rgba[i * 4 + 1]
    rgb[i * 3 + 2] = rgba[i * 4 + 2]
  }
  rgb = boxBlur(boxBlur(rgb, w, h), w, h)

  const diff = (a: number, b: number) =>
    Math.max(Math.abs(rgb[a * 3] - rgb[b * 3]), Math.abs(rgb[a * 3 + 1] - rgb[b * 3 + 1]), Math.abs(rgb[a * 3 + 2] - rgb[b * 3 + 2]))

  const background = new Uint8Array(w * h)
  const ref = new Float32Array(w * h * 3)
  const queue = new Int32Array(w * h)
  let head = 0, tail = 0
  const seed = (x: number, y: number) => {
    const i = y * w + x
    if (background[i]) return
    background[i] = 1
    queue[tail++] = i
    ref.set(rgb.subarray(i * 3, i * 3 + 3), i * 3)
  }
  // seed from the outer edge and from a ring just inside it, so a thin strip at the very
  // edge (a table edge, vignetting, a sliver of the app frame in a screenshot) can't wall the flood in
  for (const inset of [0, Math.round(Math.min(w, h) * 0.025)]) {
    for (let x = inset; x < w - inset; x++) seed(x, inset), seed(x, h - 1 - inset)
    for (let y = inset; y < h - inset; y++) seed(inset, y), seed(w - 1 - inset, y)
  }

  while (head < tail) {
    const i = queue[head++]
    const x = i % w
    const y = (i - x) / w
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0 || background[j] || diff(i, j) >= STEP) continue
      let drift = 0
      for (let c = 0; c < 3; c++) drift = Math.max(drift, Math.abs(rgb[j * 3 + c] - ref[i * 3 + c]))
      if (drift >= DRIFT) continue
      background[j] = 1
      queue[tail++] = j
      for (let c = 0; c < 3; c++) ref[j * 3 + c] = ref[i * 3 + c] * (1 - ADAPT) + rgb[j * 3 + c] * ADAPT
    }
  }

  // largest blob of non-background pixels
  const label = new Int32Array(w * h)
  let best = 0, bestSize = 0, next = 0
  for (let start = 0; start < w * h; start++) {
    if (background[start] || label[start]) continue
    next++
    let size = 0
    head = tail = 0
    queue[tail++] = start
    label[start] = next
    while (head < tail) {
      const i = queue[head++]
      size++
      const x = i % w
      const y = (i - x) / w
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && !background[j] && !label[j]) {
          label[j] = next
          queue[tail++] = j
        }
      }
    }
    if (size > bestSize) (bestSize = size), (best = next)
  }

  // nothing card-sized stands out (or the card fills the frame), so use the whole photo
  if (bestSize < w * h * 0.06 || bestSize > w * h * 0.97) return fullQuad(source.width, source.height)

  const edge: Point[] = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (label[i] !== best) continue
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || label[i - 1] !== best || label[i + 1] !== best || label[i - w] !== best || label[i + w] !== best) {
        edge.push({ x: x + 0.5, y: y + 0.5 })
      }
    }
  }

  // rough corners from the extremes along both diagonals
  const pick = (score: (p: Point) => number) => edge.reduce((a, b) => (score(b) > score(a) ? b : a))
  const rough: Quad = [pick((p) => -p.x - p.y), pick((p) => p.x - p.y), pick((p) => p.x + p.y), pick((p) => p.y - p.x)]

  // refine: fit a line to the middle stretch of each side, which skips the rounded corners
  const diag = Math.hypot(w, h)
  const lines = rough.map((a, k) => {
    const b = rough[(k + 1) % 4]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const ux = (b.x - a.x) / len
    const uy = (b.y - a.y) / len
    const side = edge.filter((p) => {
      const t = ((p.x - a.x) * ux + (p.y - a.y) * uy) / len
      const off = Math.abs((p.x - a.x) * uy - (p.y - a.y) * ux)
      return t > 0.15 && t < 0.85 && off < diag * 0.03
    })
    return side.length >= 8 ? fitLine(side) : null
  })

  const corners = rough.map((p, k) => {
    const prev = lines[(k + 3) % 4]
    const cur = lines[k]
    const hit = prev && cur ? intersect(prev, cur) : null
    // a corner that lands far from the rough guess means a bad fit, keep the guess instead
    return hit && Math.hypot(hit.x - p.x, hit.y - p.y) < diag * 0.08 ? hit : p
  })

  // pull each corner 1% toward the middle so no sliver of table survives along the edges
  const cx = corners.reduce((s, p) => s + p.x, 0) / 4
  const cy = corners.reduce((s, p) => s + p.y, 0) / 4
  return corners.map((p) => ({
    x: Math.max(0, Math.min(source.width, (p.x + (cx - p.x) * 0.01) / scale)),
    y: Math.max(0, Math.min(source.height, (p.y + (cy - p.y) * 0.01) / scale)),
  })) as Quad
}

// solves for the 3x3 homography that maps the output rectangle onto the quad
function homography(width: number, height: number, quad: Quad) {
  const from = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ]
  const a: number[][] = []
  for (let k = 0; k < 4; k++) {
    const [u, v] = from[k]
    const { x, y } = quad[k]
    a.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x])
    a.push([0, 0, 0, u, v, 1, -u * y, -v * y, y])
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col
    for (let row = col + 1; row < 8; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    for (let row = 0; row < 8; row++) {
      if (row === col) continue
      const f = a[row][col] / a[col][col]
      for (let c = col; c < 9; c++) a[row][c] -= f * a[col][c]
    }
  }
  const h = a.map((row, i) => row[8] / row[i])
  return [...h, 1]
}

export type Shape = 'card' | 'cover'

// width / height of the quad, averaging opposite sides
function quadAspect(quad: Quad) {
  const [tl, tr, br, bl] = quad
  const top = Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(br.x - bl.x, br.y - bl.y)
  const side = Math.hypot(bl.x - tl.x, bl.y - tl.y) + Math.hypot(br.x - tr.x, br.y - tr.y)
  return top / side
}

// flattens the quad into a straight rectangle. photocards snap to 2:3 with rounded corners;
// album covers keep whatever shape they were photographed as, since every version is different
export function warpCard(source: HTMLCanvasElement, quad: Quad, long = 900, shape: Shape = 'card') {
  const measured = quadAspect(quad)
  const aspect = shape === 'cover' ? measured : measured > 1 ? 1.5 : 2 / 3
  const width = Math.round(aspect >= 1 ? long : long * aspect)
  const height = Math.round(aspect >= 1 ? long / aspect : long)
  const [h0, h1, h2, h3, h4, h5, h6, h7] = homography(width, height, quad)

  const src = source.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, source.width, source.height)
  const out = new ImageData(width, height)
  const sw = source.width
  const sh = source.height

  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      const z = h6 * (u + 0.5) + h7 * (v + 0.5) + 1
      const x = Math.min(sw - 1.001, Math.max(0, (h0 * (u + 0.5) + h1 * (v + 0.5) + h2) / z - 0.5))
      const y = Math.min(sh - 1.001, Math.max(0, (h3 * (u + 0.5) + h4 * (v + 0.5) + h5) / z - 0.5))
      const x0 = Math.floor(x)
      const y0 = Math.floor(y)
      const fx = x - x0
      const fy = y - y0
      const i00 = (y0 * sw + x0) * 4
      const i10 = i00 + 4
      const i01 = i00 + sw * 4
      const i11 = i01 + 4
      const o = (v * width + u) * 4
      for (let c = 0; c < 4; c++) {
        const top = src.data[i00 + c] * (1 - fx) + src.data[i10 + c] * fx
        const bottom = src.data[i01 + c] * (1 - fx) + src.data[i11 + c] * fx
        out.data[o + c] = top * (1 - fy) + bottom * fy
      }
    }
  }

  const flat = document.createElement('canvas')
  flat.width = width
  flat.height = height
  flat.getContext('2d')!.putImageData(out, 0, 0)

  const card = document.createElement('canvas')
  card.width = width
  card.height = height
  const ctx = card.getContext('2d')!
  ctx.beginPath()
  ctx.roundRect(0, 0, width, height, Math.min(width, height) * (shape === 'cover' ? 0.012 : CORNER_RADIUS))
  ctx.clip()
  ctx.drawImage(flat, 0, 0)
  return card
}
