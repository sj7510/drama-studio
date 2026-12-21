import { reactive } from 'vue'

export interface ConfirmOptions {
  title?: string
  message: string
  confirmText?: string
  danger?: boolean
}

interface ConfirmState {
  open: boolean
  title: string
  message: string
  confirmText: string
  danger: boolean
  resolve: ((value: boolean) => void) | null
}

export const confirmState = reactive<ConfirmState>({
  open: false,
  title: '确认操作',
  message: '',
  confirmText: '确认',
  danger: false,
  resolve: null
})

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    confirmState.open = true
    confirmState.title = options.title ?? '确认操作'
    confirmState.message = options.message
    confirmState.confirmText = options.confirmText ?? '确认'
    confirmState.danger = options.danger ?? false
    confirmState.resolve = resolve
  })
}

export function settleConfirm(value: boolean): void {
  const pending = confirmState.resolve
  confirmState.open = false
  confirmState.resolve = null
  pending?.(value)
}
