export interface Env {
  DB: D1Database
  IMAGES: R2Bucket
  ADMIN_PASSWORD_HASH: string
  RP_ID?: string
}

export interface Data extends Record<string, unknown> {
  admin: boolean
}

export type Handler = PagesFunction<Env, string, Data>

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export function json(body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers)
  headers.set('content-type', 'application/json; charset=utf-8')
  headers.set('cache-control', 'no-store')
  return new Response(JSON.stringify(body), { ...init, headers })
}

export function fail(status: number, message: string) {
  return json({ error: message }, { status })
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new HttpError(415, 'expected json')
  }
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > 32_000) throw new HttpError(413, 'body too large')
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error()
    return body as T
  } catch {
    throw new HttpError(400, 'invalid json')
  }
}

export function param(ctx: { params: Record<string, string | string[]> }, name: string) {
  const value = ctx.params[name]
  return Array.isArray(value) ? value.join('/') : value
}
