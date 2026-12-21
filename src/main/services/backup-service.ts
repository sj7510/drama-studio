import { app, BrowserWindow, dialog, shell } from 'electron'
import { existsSync, rmSync } from 'node:fs'
import { exec } from '../db'
import { todayISO } from '../../shared/domain'

/**
 * 备份数据库：用 VACUUM INTO 生成一致性快照（WAL 模式下比直接复制文件更安全）。
 * VACUUM INTO 要求目标文件不存在，因此先删除同名旧文件。
 */
export async function backupDatabase(): Promise<{ canceled: boolean; path?: string }> {
  const parent = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const result = await dialog.showSaveDialog(parent, {
    title: '备份数据库',
    defaultPath: `短剧工坊-备份-${todayISO()}.db`,
    filters: [{ name: 'SQLite 数据库', extensions: ['db'] }]
  })
  if (result.canceled || !result.filePath) return { canceled: true }

  const target = result.filePath
  if (existsSync(target)) rmSync(target)
  const escaped = target.replace(/\\/g, '/').replace(/'/g, "''")
  exec(`VACUUM INTO '${escaped}'`)
  return { canceled: false, path: target }
}

export function openDataDirectory(): void {
  void shell.openPath(app.getPath('userData'))
}
