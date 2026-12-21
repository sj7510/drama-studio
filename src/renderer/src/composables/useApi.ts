import type { IpcResult } from '@shared/ipc-contract'
import { toast } from './useToast'

/**
 * 统一调用 IPC：失败时弹错误提示并返回 null，页面无需重复写 try/catch。
 * 返回值用 null 表示失败，调用方据此决定是否刷新界面。
 */
export async function call<T>(
  request: Promise<IpcResult<T>>,
  successMessage?: string
): Promise<T | null> {
  try {
    const result = await request
    if (result.ok) {
      if (successMessage) toast(successMessage)
      return result.data
    }
    toast(result.message || '操作失败', 'error')
    return null
  } catch (error) {
    toast(error instanceof Error ? error.message : '操作失败', 'error')
    return null
  }
}
