import { HttpError, type Env } from './http'

const SESSION_COOKIE = '__Host-session'
const CHALLENGE_COOKIE = '__Host-challenge'
const SESSION_TTL = 14 * 24 * 60 * 60 * 1000
const ATTEMPT_WINDOW = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_IP = 5
// a single-owner app has no legit reason for lots of failures, so cap them globally too
const MAX_ATTEMPTS_TOTAL = 30

const encoder = new TextEncoder()

function toBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
}

async function sha256(value: string) {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))))
}

export function randomToken(bytes = 32) {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)))
}

export function readCookie(request: Request, name: string) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return rest.join('=')
  }
  return null
}

function cookie(name: string, value: string, maxAgeSeconds: number) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`
}

export async function createSession(env: Env) {
  const token = randomToken()
  const expiresAt = Date.now() + SESSION_TTL
  await env.DB.batch([
    env.DB.prepare('delete from sessions where expires_at < ?1').bind(Date.now()),
    env.DB.prepare('insert into sessions (token_hash, expires_at) values (?1, ?2)').bind(await sha256(token), expiresAt),
  ])
  return cookie(SESSION_COOKIE, token, SESSION_TTL / 1000)
}

export async function destroySession(request: Request, env: Env) {
  const token = readCookie(request, SESSION_COOKIE)
  if (token) await env.DB.prepare('delete from sessions where token_hash = ?1').bind(await sha256(token)).run()
  return cookie(SESSION_COOKIE, '', 0)
}

export async function isAdmin(request: Request, env: Env) {
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return false
  const row = await env.DB.prepare('select 1 from sessions where token_hash = ?1 and expires_at > ?2')
    .bind(await sha256(token), Date.now())
    .first()
  return row !== null
}

export async function verifyPassword(password: string, stored: string | undefined) {
  const [scheme, iterations, salt, hash] = (stored ?? '').split('$')
  if (scheme !== 'pbkdf2' || !iterations || !salt || !hash) {
    throw new HttpError(500, 'ADMIN_PASSWORD_HASH is not set')
  }
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: Number(iterations) },
    key,
    256,
  )
  const expected = fromBase64(hash)
  return derived.byteLength === expected.byteLength && crypto.subtle.timingSafeEqual(derived, expected)
}

export function clientIp(request: Request) {
  return request.headers.get('cf-connecting-ip') ?? 'local'
}

export async function assertNotRateLimited(env: Env, ip: string) {
  const row = await env.DB.prepare('select count(*) as total, coalesce(sum(ip = ?1), 0) as mine from login_attempts where at > ?2')
    .bind(ip, Date.now() - ATTEMPT_WINDOW)
    .first<{ total: number; mine: number }>()
  if (row && (row.mine >= MAX_ATTEMPTS_PER_IP || row.total >= MAX_ATTEMPTS_TOTAL)) {
    throw new HttpError(429, 'too many attempts, try again in a few minutes')
  }
}

export async function recordFailedAttempt(env: Env, ip: string) {
  await env.DB.batch([
    env.DB.prepare('delete from login_attempts where at < ?1').bind(Date.now() - ATTEMPT_WINDOW),
    env.DB.prepare('insert into login_attempts (ip, at) values (?1, ?2)').bind(ip, Date.now()),
  ])
}

export async function saveChallenge(env: Env, challenge: string) {
  const id = randomToken(16)
  await env.DB.batch([
    env.DB.prepare('delete from challenges where expires_at < ?1').bind(Date.now()),
    env.DB.prepare('insert into challenges (id, challenge, expires_at) values (?1, ?2, ?3)').bind(id, challenge, Date.now() + 5 * 60 * 1000),
  ])
  return cookie(CHALLENGE_COOKIE, id, 300)
}

// challenges are single use: read and delete in one go so a replayed response can't reuse one
export async function takeChallenge(request: Request, env: Env) {
  const id = readCookie(request, CHALLENGE_COOKIE)
  if (!id) throw new HttpError(400, 'challenge expired, try again')
  const row = await env.DB.prepare('delete from challenges where id = ?1 and expires_at > ?2 returning challenge')
    .bind(id, Date.now())
    .first<{ challenge: string }>()
  if (!row) throw new HttpError(400, 'challenge expired, try again')
  return row.challenge
}

export function relyingParty(request: Request, env: Env) {
  const url = new URL(request.url)
  return { rpID: env.RP_ID || url.hostname, origin: url.origin }
}
