import { isAdmin } from '../../server/auth'
import { fail, HttpError, type Handler } from '../../server/http'

const PUBLIC_WRITES = new Set([
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/passkey/login-options',
  '/api/auth/passkey/login-verify',
])

export const onRequest: Handler = async (ctx) => {
  const { request, env } = ctx
  const url = new URL(request.url)
  const write = !['GET', 'HEAD', 'OPTIONS'].includes(request.method)

  // samesite=strict covers most csrf, the origin check covers older browsers and subdomain tricks
  if (write && request.headers.get('origin') !== url.origin) return fail(403, 'cross-origin request blocked')

  try {
    ctx.data.admin = await isAdmin(request, env)
    if (write && !ctx.data.admin && !PUBLIC_WRITES.has(url.pathname)) return fail(401, 'login required')
    return await ctx.next()
  } catch (err) {
    if (err instanceof HttpError) return fail(err.status, err.message)
    console.error(err)
    return fail(500, 'something went wrong')
  }
}
