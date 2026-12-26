import { fail, param, type Handler } from '../../../server/http'
import { IMAGE_KEY } from '../../../server/items'

export const onRequestGet: Handler = async (ctx) => {
  const key = param(ctx, 'key')
  if (!IMAGE_KEY.test(key)) return fail(404, 'not found')

  // keys are random and never reused, so the edge cache can hold them forever
  const cache = (caches as unknown as { default: Cache }).default
  const cached = await cache.match(ctx.request)
  if (cached) return cached

  const object = await ctx.env.IMAGES.get(key)
  if (!object) return fail(404, 'not found')

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('etag', object.httpEtag)
  headers.set('x-content-type-options', 'nosniff')
  headers.set('content-security-policy', "default-src 'none'")
  const response = new Response(object.body, { headers })
  ctx.waitUntil(cache.put(ctx.request, response.clone()))
  return response
}
