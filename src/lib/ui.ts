import { signal } from '@preact/signals'
import type { Category, Item, Section } from '../../shared/constants'

export type ModalState =
  | { type: 'detail'; id: string }
  | { type: 'form'; item?: Item; section: Section; category?: Category }
  | { type: 'scanner'; binderId?: string }
  | { type: 'binder'; id?: string }
  | { type: 'fill'; binderId: string; slot: number }
  | { type: 'login' }
  | null

export const openBinderPage = signal<{ binderId: string; from: number } | null>(null)

export const modal = signal<ModalState>(null)
export const open = (next: ModalState) => (modal.value = next)
export const close = () => (modal.value = null)
