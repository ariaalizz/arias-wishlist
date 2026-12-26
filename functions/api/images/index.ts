import { MAX_IMAGE_BYTES } from '../../../shared/constants'
import { HttpError, json, type Handler } from '../../../server/http'

// check the actual bytes, not just the content-type header the client claims
function sniff(bytes: Uint8Array) {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { ext: 'webp', type: 'image/webp' }
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return { ext: 'png', type: 'image/png' }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' }
  return null
}

export const onRequestPost: Handler = async ({ request, env }) => {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES) throw new HttpError(413, 'image too large')
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (!bytes.byteLength) throw new HttpError(400, 'empty upload')
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new HttpError(413, 'image too large')

  const kind = sniff(bytes)
  if (!kind) throw new HttpError(415, 'only webp, png or jpeg images')

  const key = `${crypto.randomUUID()}.${kind.ext}`
  await env.IMAGES.put(key, bytes, {
    httpMetadata: { contentType: kind.type, cacheControl: 'public, max-age=31536000, immutable' },
  })
  return json({ key, url: `/api/images/${key}` }, { status: 201 })
}
