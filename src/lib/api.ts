import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { get, set } from 'idb-keyval'
import { sectionFor, type Binder, type Item } from '../../shared/constants'
import { sampleData } from './sample'

export type ItemInput = Partial<Omit<Item, 'id' | 'createdAt' | 'slot'>>
export type BinderInput = Partial<Pick<Binder, 'name' | 'layout'>>

export interface Data {
  items: Item[]
  binders: Binder[]
}

export interface Backend {
  load(): Promise<Data>
  uploadImage(blob: Blob): Promise<string>
  createItem(input: ItemInput, from?: number): Promise<void>
  updateItem(id: string, input: ItemInput): Promise<void>
  deleteItem(id: string): Promise<void>
  createBinder(input: BinderInput): Promise<void>
  updateBinder(id: string, input: BinderInput): Promise<void>
  deleteBinder(id: string): Promise<void>
  place(binderId: string, itemId: string, slot?: number, from?: number): Promise<void>
  unplace(binderId: string, itemId: string): Promise<void>
  addPage(binderId: string, after: number): Promise<void>
  removePage(binderId: string, page: number): Promise<void>
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

interface Options {
  method?: string
  body?: Blob | object
  headers?: Record<string, string>
}

async function request<T = unknown>(path: string, { method = 'GET', body, headers }: Options = {}) {
  const isJson = body !== undefined && !(body instanceof Blob)
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: isJson ? { 'content-type': 'application/json' } : headers,
    body: isJson ? JSON.stringify(body) : body,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? `request failed (${res.status})`)
  return data as T
}

export const remote: Backend = {
  load: () => request<Data>('/api/data'),
  uploadImage: async (blob) => (await request<{ url: string }>('/api/images', { method: 'POST', body: blob, headers: { 'content-type': blob.type } })).url,
  createItem: (input, from) => request('/api/items', { method: 'POST', body: { ...input, from } }).then(() => {}),
  updateItem: (id, input) => request(`/api/items/${id}`, { method: 'PATCH', body: input }).then(() => {}),
  deleteItem: (id) => request(`/api/items/${id}`, { method: 'DELETE' }).then(() => {}),
  createBinder: (input) => request('/api/binders', { method: 'POST', body: input }).then(() => {}),
  updateBinder: (id, input) => request(`/api/binders/${id}`, { method: 'PATCH', body: input }).then(() => {}),
  deleteBinder: (id) => request(`/api/binders/${id}`, { method: 'DELETE' }).then(() => {}),
  place: (binderId, itemId, slot, from) => request(`/api/binders/${binderId}/place`, { method: 'POST', body: { itemId, slot, from } }).then(() => {}),
  unplace: (binderId, itemId) => request(`/api/binders/${binderId}/place`, { method: 'DELETE', body: { itemId } }).then(() => {}),
  addPage: (binderId, after) => request(`/api/binders/${binderId}/pages`, { method: 'POST', body: { page: after } }).then(() => {}),
  removePage: (binderId, page) => request(`/api/binders/${binderId}/pages`, { method: 'DELETE', body: { page } }).then(() => {}),
}

// browser-only copy of the data for when there's no backend (plain `vite` dev or a static preview).
// it mirrors the server rules closely enough for the ui, nothing here is trusted by anything else.
const STORE_KEY = 'arias-wishlist-demo'

async function readLocal(): Promise<Data> {
  const saved = await get<Data>(STORE_KEY)
  if (saved) return saved
  const seeded = sampleData()
  await set(STORE_KEY, seeded)
  return seeded
}

async function mutate(fn: (data: Data) => void) {
  const data = await readLocal()
  fn(data)
  await set(STORE_KEY, data)
}

function freeSlot(data: Data, binderId: string, from?: number) {
  const slots = data.items.filter((i) => i.binderId === binderId).map((i) => i.slot!)
  const taken = new Set(slots)
  let slot = from ?? Math.max(-1, ...slots) + 1
  while (taken.has(slot)) slot++
  return slot
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

export const local: Backend = {
  load: readLocal,
  uploadImage: blobToDataUrl,
  createItem: (input, from) =>
    mutate((data) => {
      const binderId = input.binderId ?? null
      data.items.unshift({
        section: 'wishlist',
        category: 'photocard',
        name: '',
        member: null,
        era: null,
        pcType: null,
        version: null,
        widthMm: null,
        heightMm: null,
        depthMm: null,
        status: 'wishlist',
        notes: null,
        image: null,
        ...input,
        ...(input.status ? { section: sectionFor(input.status) } : {}),
        ...(binderId ? { section: 'collection', status: 'collected' } : {}),
        binderId,
        slot: binderId ? freeSlot(data, binderId, from) : null,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      })
    }),
  updateItem: (id, input) =>
    mutate((data) => {
      const item = data.items.find((i) => i.id === id)
      if (!item) return
      Object.assign(item, input)
      if (input.status) item.section = sectionFor(input.status)
      if (item.section === 'wishlist') Object.assign(item, { binderId: null, slot: null })
    }),
  deleteItem: (id) => mutate((data) => void (data.items = data.items.filter((i) => i.id !== id))),
  createBinder: (input) =>
    mutate((data) => void data.binders.push({ name: 'new binder', layout: 9, ...input, pages: 1, id: crypto.randomUUID(), createdAt: Date.now() })),
  updateBinder: (id, input) => mutate((data) => void Object.assign(data.binders.find((b) => b.id === id) ?? {}, input)),
  deleteBinder: (id) =>
    mutate((data) => {
      data.binders = data.binders.filter((b) => b.id !== id)
      for (const item of data.items) if (item.binderId === id) Object.assign(item, { binderId: null, slot: null })
    }),
  place: (binderId, itemId, slot, from) =>
    mutate((data) => {
      const item = data.items.find((i) => i.id === itemId)
      if (!item) return
      const target = slot ?? freeSlot(data, binderId, from)
      const occupant = data.items.find((i) => i.binderId === binderId && i.slot === target && i.id !== itemId)
      if (occupant) Object.assign(occupant, { binderId: item.binderId, slot: item.binderId ? item.slot : null })
      Object.assign(item, { binderId, slot: target, section: 'collection', status: 'collected' })
    }),
  unplace: (binderId, itemId) =>
    mutate((data) => {
      const item = data.items.find((i) => i.id === itemId && i.binderId === binderId)
      if (item) Object.assign(item, { binderId: null, slot: null })
    }),
  addPage: (binderId, after) =>
    mutate((data) => {
      const binder = data.binders.find((b) => b.id === binderId)
      if (!binder) return
      for (const i of data.items) if (i.binderId === binderId && i.slot! >= (after + 1) * binder.layout) i.slot! += binder.layout
      binder.pages++
    }),
  removePage: (binderId, page) =>
    mutate((data) => {
      const binder = data.binders.find((b) => b.id === binderId)
      if (!binder || binder.pages <= 1) return
      const start = page * binder.layout
      const cards = data.items.filter((i) => i.binderId === binderId)
      if (cards.some((i) => i.slot! >= start && i.slot! < start + binder.layout)) throw new Error('take the cards out of this page first')
      for (const i of cards) if (i.slot! >= start + binder.layout) i.slot! -= binder.layout
      binder.pages--
    }),
}

export const auth = {
  session: () => request<{ admin: boolean; hasPasskey: boolean }>('/api/auth/session'),
  login: (password: string) => request('/api/auth/login', { method: 'POST', body: { password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  async passkeyLogin() {
    const optionsJSON = await request<Parameters<typeof startAuthentication>[0]['optionsJSON']>('/api/auth/passkey/login-options', { method: 'POST' })
    const response = await startAuthentication({ optionsJSON })
    await request('/api/auth/passkey/login-verify', { method: 'POST', body: { response } })
  },
  async passkeyRegister(label: string) {
    const optionsJSON = await request<Parameters<typeof startRegistration>[0]['optionsJSON']>('/api/auth/passkey/register-options', { method: 'POST' })
    const response = await startRegistration({ optionsJSON })
    await request('/api/auth/passkey/register-verify', { method: 'POST', body: { response, label } })
  },
  passkeys: () => request<{ id: string; label: string | null; createdAt: number }[]>('/api/auth/passkeys'),
  removePasskey: (id: string) => request(`/api/auth/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
