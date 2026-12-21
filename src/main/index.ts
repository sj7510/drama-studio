import { app, BrowserWindow, dialog, Menu } from 'electron'
import { join } from 'node:path'
import { closeDatabase, configureDatabase, initDatabase } from './db'
import { registerIpcHandlers } from './ipc'
import { createMainWindow } from './window'

app.setName('DramaStudio')
app.setAppUserModelId('com.dramastudio.app')
// 固定数据目录，避免受 package.json 名称变更影响
app.setPath('userData', join(app.getPath('appData'), 'DramaStudio'))

let mainWindow: BrowserWindow | null = null

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    try {
      configureDatabase(join(app.getPath('userData'), 'data.db'))
      initDatabase()
    } catch (error) {
      dialog.showErrorBox(
        '数据库初始化失败',
        `无法打开本地数据库，请检查目录权限后重试。\n\n${error instanceof Error ? error.message : String(error)}`
      )
      app.quit()
      return
    }

    Menu.setApplicationMenu(null)
    registerIpcHandlers()

    mainWindow = createMainWindow()
    mainWindow.on('closed', () => {
      mainWindow = null
    })

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow()
      }
    })
  })

  app.on('window-all-closed', () => {
    app.quit()
  })

  app.on('before-quit', () => {
    closeDatabase()
  })
}
