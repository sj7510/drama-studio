import { BrowserWindow, screen, shell } from 'electron'
import { join } from 'node:path'
import { getSetting, setSetting } from './db/repo/settings'

const DEFAULT_WIDTH = 1320
const DEFAULT_HEIGHT = 860
const MIN_WIDTH = 1060
const MIN_HEIGHT = 700

interface WindowBounds {
  x?: number
  y?: number
  width: number
  height: number
}

/** 读取上次窗口位置，若已不在任何显示器可视区域内则回退为默认尺寸居中 */
function loadBounds(): WindowBounds {
  const raw = getSetting('window.bounds')
  if (!raw) return { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT }

  try {
    const parsed = JSON.parse(raw) as Partial<WindowBounds>
    const width = Math.max(MIN_WIDTH, Number(parsed.width) || DEFAULT_WIDTH)
    const height = Math.max(MIN_HEIGHT, Number(parsed.height) || DEFAULT_HEIGHT)
    let x = Number.isFinite(parsed.x) ? Number(parsed.x) : undefined
    let y = Number.isFinite(parsed.y) ? Number(parsed.y) : undefined

    if (x !== undefined && y !== undefined) {
      const visible = screen.getAllDisplays().some((display) => {
        const area = display.workArea
        return x! < area.x + area.width && x! + width > area.x && y! < area.y + area.height && y! + height > area.y
      })
      if (!visible) {
        x = undefined
        y = undefined
      }
    }

    return { x, y, width, height }
  } catch {
    return { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT }
  }
}

function persistBounds(win: BrowserWindow): void {
  if (win.isMinimized() || win.isMaximized() || win.isFullScreen()) return
  const bounds = win.getBounds()
  setSetting('window.bounds', JSON.stringify(bounds))
}

export function createMainWindow(): BrowserWindow {
  const bounds = loadBounds()
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    show: false,
    title: '短剧工坊',
    backgroundColor: '#F6F7F9',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  win.once('ready-to-show', () => win.show())
  win.on('close', () => persistBounds(win))

  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) event.preventDefault()
  })

  win.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') {
      win.webContents.toggleDevTools()
    }
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (devServerUrl) {
    void win.loadURL(devServerUrl)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}
