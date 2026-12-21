import { ipcMain } from 'electron'
import type { IpcResult } from '../../shared/ipc-contract'

function toMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return typeof error === 'string' ? error : '操作失败，请重试'
}

/** 统一包装 IPC：业务异常转成 { ok: false, message }，避免渲染进程收到未处理异常 */
export function handle<T>(
  channel: string,
  handler: (...args: unknown[]) => T | Promise<T>
): void {
  ipcMain.handle(channel, async (_event, ...args: unknown[]): Promise<IpcResult<T>> => {
    try {
      const data = await handler(...args)
      return { ok: true, data }
    } catch (error) {
      console.error(`[ipc] ${channel} 执行失败:`, error)
      return { ok: false, message: toMessage(error) }
    }
  })
}

export function asString(value: unknown, label = '参数'): string {
  if (typeof value !== 'string' || !value) throw new Error(`${label}不正确`)
  return value
}

export function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

export function asNumber(value: unknown, label = '参数'): number {
  const num = Number(value)
  if (!Number.isFinite(num)) throw new Error(`${label}不正确`)
  return num
}
