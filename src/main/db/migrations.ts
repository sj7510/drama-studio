import type { DatabaseSync } from 'node:sqlite'

/**
 * 数据库迁移脚本，按 PRAGMA user_version 递增执行。
 * 只允许追加新版本，不要修改已发布版本的 SQL。
 */
const MIGRATIONS: string[] = [
  // v1：基础表结构
  `
  CREATE TABLE members (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT '#3B6FE0',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('plan','active','done','paused')),
    start_date TEXT,
    planned_end_date TEXT,
    actual_end_date TEXT,
    deleted INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0,1)),
    deleted_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_projects_deleted ON projects(deleted, status);

  CREATE TABLE project_members (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, member_id)
  );
  CREATE INDEX idx_pm_member ON project_members(member_id);

  CREATE TABLE episodes (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    episode_no INTEGER NOT NULL CHECK (episode_no > 0),
    status TEXT NOT NULL CHECK (status IN ('canvas','gen','edit','revise','done')),
    owner_id TEXT REFERENCES members(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, episode_no)
  );
  CREATE INDEX idx_episodes_project_status ON episodes(project_id, status);
  CREATE INDEX idx_episodes_owner ON episodes(owner_id);

  CREATE TABLE project_tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    task_key TEXT NOT NULL CHECK (task_key IN ('script','prompt','asset','delivery')),
    status TEXT NOT NULL CHECK (status IN ('todo','doing','done')),
    updated_at TEXT NOT NULL,
    UNIQUE (project_id, task_key)
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `
]

export function migrate(db: DatabaseSync): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined
  const current = Number(row?.user_version ?? 0)
  if (current >= MIGRATIONS.length) return

  for (let index = current; index < MIGRATIONS.length; index++) {
    db.exec('BEGIN')
    try {
      db.exec(MIGRATIONS[index])
      db.exec(`PRAGMA user_version = ${index + 1}`)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}

export const SCHEMA_VERSION = MIGRATIONS.length
