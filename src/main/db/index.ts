import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { migrate } from './migrations'

export type SqlParam = string | number | null

let handle: DatabaseSync | null = null
let databasePath = ''
let transactionDepth = 0

/** 由主进程在 app ready 前配置数据文件路径（保持本模块不依赖 electron，便于单测） */
export function configureDatabase(file: string): void {
  databasePath = file
}

export function getDatabasePath(): string {
  return databasePath
}

export function initDatabase(): void {
  if (handle) return
  if (!databasePath) throw new Error('未配置数据库路径')
  mkdirSync(dirname(databasePath), { recursive: true })
  const db = new DatabaseSync(databasePath)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA synchronous = NORMAL')
  db.exec('PRAGMA busy_timeout = 5000')
  db.exec('PRAGMA foreign_keys = ON')
  migrate(db)
  handle = db
}

export function closeDatabase(): void {
  if (!handle) return
  handle.close()
  handle = null
  transactionDepth = 0
}

export function getDb(): DatabaseSync {
  if (!handle) throw new Error('数据库尚未初始化')
  return handle
}

/** node:sqlite 返回的是 null 原型对象，这里统一转成普通对象，便于结构化克隆与展开 */
function toPlain<T>(row: unknown): T {
  return { ...(row as Record<string, unknown>) } as T
}

export function all<T>(sql: string, params: SqlParam[] = []): T[] {
  const rows = getDb().prepare(sql).all(...params) as unknown[]
  return rows.map((row) => toPlain<T>(row))
}

export function one<T>(sql: string, params: SqlParam[] = []): T | null {
  const row = getDb().prepare(sql).get(...params)
  return row === undefined ? null : toPlain<T>(row)
}

export function run(sql: string, params: SqlParam[] = []): { changes: number } {
  const result = getDb().prepare(sql).run(...params)
  return { changes: Number(result.changes) }
}

export function exec(sql: string): void {
  getDb().exec(sql)
}

/** 同步事务；嵌套调用时复用外层事务，避免 SQLite 不支持的嵌套 BEGIN */
export function transaction<T>(fn: () => T): T {
  const db = getDb()
  if (transactionDepth > 0) {
    transactionDepth += 1
    try {
      return fn()
    } finally {
      transactionDepth -= 1
    }
  }

  db.exec('BEGIN IMMEDIATE')
  transactionDepth = 1
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    try {
      db.exec('ROLLBACK')
    } catch {
      // 回滚失败时保留原始错误
    }
    throw error
  } finally {
    transactionDepth = 0
  }
}
