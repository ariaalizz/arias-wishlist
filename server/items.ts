import { CATEGORIES, LAYOUTS, MEMBERS, SECTIONS, STATUSES, sectionFor, type Binder, type Item } from '../shared/constants'
import { HttpError, type Env } from './http'

export interface ItemRow {
  id: string
  section: string
  category: string
  name: string
  member: string | null
  era: string | null
  pc_type: string | null
  version: string | null
  width_mm: number | null
  height_mm: number | null
  depth_mm: number | null
  status: string
  notes: string | null
  image_key: string | null
  binder_id: string | null
  slot: number | null
  created_at: number
}

export interface BinderRow {
  id: string
  name: string
  layout: number
  pages: number
  created_at: number
}

export const IMAGE_KEY = /^[a-f0-9-]{36}\.(webp|png|jpg)$/

export function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    section: row.section as Item['section'],
    category: row.category as Item['category'],
    name: row.name,
    member: row.member as Item['member'],
    era: row.era,
    pcType: row.pc_type,
    version: row.version,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    depthMm: row.depth_mm,
    status: row.status as Item['status'],
    notes: row.notes,
    image: row.image_key ? `/api/images/${row.image_key}` : null,
    binderId: row.binder_id,
    slot: row.slot,
    createdAt: row.created_at,
  }
}

export function toBinder(row: BinderRow): Binder {
  return { id: row.id, name: row.name, layout: row.layout as Binder['layout'], pages: row.pages, createdAt: row.created_at }
}

function text(value: unknown, field: string, max: number, required = false) {
  if (value === undefined) return undefined
  if (value === null || value === '') {
    if (required) throw new HttpError(400, `${field} is required`)
    return null
  }
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text`)
  const trimmed = value.trim().replace(/[\u0000-\u001f\u007f]/g, '')
  if (required && !trimmed) throw new HttpError(400, `${field} is required`)
  if (trimmed.length > max) throw new HttpError(400, `${field} is too long`)
  return trimmed || null
}

function oneOf<T extends string | number>(value: unknown, field: string, options: readonly T[], nullable = false) {
  if (value === undefined) return undefined
  if (value === null && nullable) return null
  if (!options.includes(value as T)) throw new HttpError(400, `invalid ${field}`)
  return value as T
}

function millimetres(value: unknown, field: string) {
  if (value === undefined || value === null || value === '') return value === undefined ? undefined : null
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1 || n > 600) throw new HttpError(400, `${field} must be a whole number of mm`)
  return n
}

function imageKey(value: unknown) {
  if (value === undefined || value === null) return value
  if (typeof value !== 'string') throw new HttpError(400, 'invalid image')
  const key = value.replace(/^\/api\/images\//, '')
  if (!IMAGE_KEY.test(key)) throw new HttpError(400, 'invalid image')
  return key
}

// maps the json body onto db columns, dropping anything we don't know about
export function parseItemInput(body: Record<string, unknown>, creating: boolean) {
  const fields = {
    section: oneOf(body.section, 'section', SECTIONS),
    category: oneOf(body.category, 'category', CATEGORIES),
    name: text(body.name, 'name', 120, creating),
    member: oneOf(body.member, 'member', MEMBERS, true),
    era: text(body.era, 'era', 120),
    pc_type: text(body.pcType, 'pc type', 60),
    version: text(body.version, 'version', 80),
    width_mm: millimetres(body.widthMm, 'width'),
    height_mm: millimetres(body.heightMm, 'height'),
    depth_mm: millimetres(body.depthMm, 'thickness'),
    status: oneOf(body.status, 'status', STATUSES),
    notes: text(body.notes, 'notes', 500),
    image_key: imageKey(body.image),
  }
  if (fields.status) fields.section = sectionFor(fields.status)
  else if (fields.section) fields.status = fields.section === 'wishlist' ? 'wishlist' : 'collected'
  if (creating && (!fields.section || !fields.category)) throw new HttpError(400, 'status and category are required')
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined))
}

export function parseBinderInput(body: Record<string, unknown>, creating: boolean) {
  const layout = body.layout === undefined && creating ? 9 : body.layout
  const fields = {
    name: text(body.name, 'name', 60, creating),
    layout: oneOf(layout === undefined ? undefined : Number(layout), 'layout', LAYOUTS),
  }
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined))
}

export async function getItemRow(env: Env, id: string) {
  const row = await env.DB.prepare('select * from items where id = ?1').bind(id).first<ItemRow>()
  if (!row) throw new HttpError(404, 'item not found')
  return row
}

// the first empty pocket from `from` on, or right after the last card when no start is given
export async function firstFreeSlot(env: Env, binderId: string, from?: unknown) {
  const { results } = await env.DB.prepare('select slot from items where binder_id = ?1 order by slot').bind(binderId).all<{ slot: number }>()
  const start = Number.isInteger(from) && (from as number) >= 0 && (from as number) <= 9 * 200 ? (from as number) : null
  if (start === null) return results.length ? results[results.length - 1].slot + 1 : 0
  let slot = start
  for (const row of results) {
    if (row.slot < slot) continue
    if (row.slot !== slot) break
    slot++
  }
  return slot
}

export async function assertBinder(env: Env, id: string) {
  const row = await env.DB.prepare('select id, layout, pages from binders where id = ?1').bind(id).first<{ id: string; layout: number; pages: number }>()
  if (!row) throw new HttpError(404, 'binder not found')
  return row
}

// a card dropped past the last page (the scanner filling a full binder) grows the binder
export function growPages(env: Env, binderId: string, slot: number) {
  return env.DB.prepare('update binders set pages = max(pages, cast(?2 as integer) / layout + 1) where id = ?1').bind(binderId, slot)
}

export async function deleteImage(env: Env, key: string | null) {
  if (key) await env.IMAGES.delete(key)
}
