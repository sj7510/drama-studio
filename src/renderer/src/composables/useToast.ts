import { reactive } from 'vue'

export interface ToastItem {
  id: number
  text: string
  type: 'success' | 'error'
}

export const toasts = reactive<ToastItem[]>([])

let sequence = 0

export function toast(text: string, type: 'success' | 'error' = 'success'): void {
  const id = ++sequence
  toasts.push({ id, text, type })
  window.setTimeout(() => {
    const index = toasts.findIndex((item) => item.id === id)
    if (index >= 0) toasts.splice(index, 1)
  }, 2200)
}
