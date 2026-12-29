import { computed, signal } from '@preact/signals'
import type { Binder, Item } from '../../shared/constants'
import { ApiError, auth, local, remote, type Backend } from './api'
import { openBinderPage } from './ui'

export const items = signal<Item[]>([])
export const binders = signal<Binder[]>([])
export const loaded = signal(false)
export const admin = signal(false)
export const hasPasskey = signal(false)
export const demo = signal(false)
export const toast = signal<string | null>(null)

export const wishlist = computed(() => items.value.filter((i) => i.section === 'wishlist'))
export const collection = computed(() => items.value.filter((i) => i.section === 'collection'))

let backend: Backend = remote

export async function refresh() {
  const data = await backend.load()
  items.value = data.items
  binders.value = data.binders
}

function missingApi(err: unknown) {
  if (import.meta.env.DEV) return true
  return !(err instanceof ApiError) || err.status === 404 || err.status === 502 || err.status === 504
}

export async function boot() {
  try {
    const data = await remote.load()
    if (!Array.isArray(data.items)) throw new Error('no api')
    items.value = data.items
    binders.value = data.binders
    const session = await auth.session()
    admin.value = session.admin
    hasPasskey.value = session.hasPasskey
  } catch (err) {
    if (!missingApi(err)) {
      notify('could not load the wishlist, try refreshing')
      throw err
    }
    backend = local
    demo.value = true
    await refresh()
  } finally {
    loaded.value = true
  }
}

let toastTimer: ReturnType<typeof setTimeout>
export function notify(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = null), 3200)
}

// every write goes through here so errors surface the same way and the data stays in sync
async function write(fn: (b: Backend) => Promise<unknown>, done?: string) {
  try {
    await fn(backend)
    await refresh()
    if (done) notify(done)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) admin.value = false
    notify(err instanceof Error ? err.message : 'something went wrong')
    throw err
  }
}

const startFor = (binderId?: string | null) => (binderId && openBinderPage.value?.binderId === binderId ? openBinderPage.value.from : undefined)

export const actions = {
  uploadImage: (blob: Blob) => backend.uploadImage(blob),
  createItem: (input: Parameters<Backend['createItem']>[0]) => write((b) => b.createItem(input, startFor(input.binderId)), 'saved ✦'),
  updateItem: (id: string, input: Parameters<Backend['updateItem']>[1]) => write((b) => b.updateItem(id, input), 'updated ✦'),
  deleteItem: (id: string) => write((b) => b.deleteItem(id), 'deleted'),
  createBinder: (input: Parameters<Backend['createBinder']>[0]) => write((b) => b.createBinder(input), 'binder made ✦'),
  updateBinder: (id: string, input: Parameters<Backend['updateBinder']>[1]) => write((b) => b.updateBinder(id, input)),
  deleteBinder: (id: string) => write((b) => b.deleteBinder(id), 'binder removed'),
  place: (binderId: string, itemId: string, slot?: number) => write((b) => b.place(binderId, itemId, slot, startFor(binderId))),
  unplace: (binderId: string, itemId: string) => write((b) => b.unplace(binderId, itemId), 'taken out of the binder'),
  addPage: (binderId: string, after: number) => write((b) => b.addPage(binderId, after), 'page added ✦'),
  removePage: (binderId: string, page: number) => write((b) => b.removePage(binderId, page), 'page removed'),
}

export async function logout() {
  if (demo.value) return void (admin.value = false)
  await auth.logout()
  admin.value = false
  notify('logged out')
}
