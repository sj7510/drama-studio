import { all, one, run } from '../index'
import type {
  MemberBrief,
  ProjectDetail,
  ProjectStatus,
  ProjectSummary,
  TrashItem
} from '../../../shared/types'
import { buildProgress } from '../../../shared/domain'

interface ProjectAggRow {
  id: string
  name: string
  status: ProjectStatus
  startDate: string | null
  plannedEndDate: string | null
  actualEndDate: string | null
  createdAt: string
  updatedAt: string
  episodeTotal: number
  episodeDone: number
  taskDone: number
}

interface MemberRow {
  projectId: string
  id: string
  name: string
  color: string
}

const AGG_SELECT = `
  SELECT p.id,
         p.name,
         p.status,
         p.start_date       AS startDate,
         p.planned_end_date AS plannedEndDate,
         p.actual_end_date  AS actualEndDate,
         p.created_at       AS createdAt,
         p.updated_at       AS updatedAt,
         (SELECT COUNT(*) FROM episodes e WHERE e.project_id = p.id)                        AS episodeTotal,
         (SELECT COUNT(*) FROM episodes e WHERE e.project_id = p.id AND e.status = 'done')  AS episodeDone,
         (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.status = 'done') AS taskDone
  FROM projects p
`

const MEMBER_SELECT = `
  SELECT pm.project_id AS projectId,
         m.id         AS id,
         m.name       AS name,
         m.color      AS color
  FROM project_members pm
  JOIN members m ON m.id = pm.member_id
`

function groupMembers(rows: MemberRow[]): Map<string, MemberBrief[]> {
  const map = new Map<string, MemberBrief[]>()
  for (const row of rows) {
    const list = map.get(row.projectId) ?? []
    list.push({ id: row.id, name: row.name, color: row.color })
    map.set(row.projectId, list)
  }
  return map
}

function toSummary(row: ProjectAggRow, members: MemberBrief[]): ProjectSummary {
  const episodeTotal = Number(row.episodeTotal ?? 0)
  const episodeDone = Number(row.episodeDone ?? 0)
  const taskDone = Number(row.taskDone ?? 0)
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    startDate: row.startDate,
    plannedEndDate: row.plannedEndDate,
    actualEndDate: row.actualEndDate,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    episodeTotal,
    episodeDone,
    taskDone,
    ...buildProgress(episodeDone, episodeTotal, taskDone),
    members
  }
}

/** 未删除项目；排序：制作中 > 筹备中 > 已暂停 > 已完成，同组按创建时间倒序 */
export function listActive(keyword?: string): ProjectSummary[] {
  const trimmed = (keyword ?? '').trim()
  const where = trimmed ? 'WHERE p.deleted = 0 AND p.name LIKE ?' : 'WHERE p.deleted = 0'
  const params = trimmed ? [`%${trimmed}%`] : []
  const rows = all<ProjectAggRow>(
    `${AGG_SELECT}
     ${where}
     ORDER BY CASE p.status
                WHEN 'active' THEN 0
                WHEN 'plan' THEN 1
                WHEN 'paused' THEN 2
                ELSE 3
              END,
              p.created_at DESC`,
    params
  )
  if (rows.length === 0) return []
  const memberRows = all<MemberRow>(
    `${MEMBER_SELECT} JOIN projects p ON p.id = pm.project_id WHERE p.deleted = 0
     ORDER BY m.created_at ASC`
  )
  const memberMap = groupMembers(memberRows)
  return rows.map((row) => toSummary(row, memberMap.get(row.id) ?? []))
}

export function findSummary(id: string): ProjectSummary | null {
  const row = one<ProjectAggRow>(`${AGG_SELECT} WHERE p.id = ?`, [id])
  if (!row) return null
  const memberRows = all<MemberRow>(`${MEMBER_SELECT} WHERE pm.project_id = ?`, [id])
  return toSummary(row, groupMembers(memberRows).get(id) ?? [])
}

export function exists(id: string): boolean {
  return one<{ c: number }>('SELECT COUNT(*) AS c FROM projects WHERE id = ?', [id])!.c > 0
}

export function isDeleted(id: string): boolean {
  const row = one<{ deleted: number }>('SELECT deleted FROM projects WHERE id = ?', [id])
  return !row || Number(row.deleted) === 1
}

export function insertProject(project: {
  id: string
  name: string
  status: ProjectStatus
  startDate: string | null
  plannedEndDate: string | null
  actualEndDate: string | null
  now: string
}): void {
  run(
    `INSERT INTO projects (id, name, status, start_date, planned_end_date, actual_end_date,
                           deleted, deleted_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`,
    [
      project.id,
      project.name,
      project.status,
      project.startDate,
      project.plannedEndDate,
      project.actualEndDate,
      project.now,
      project.now
    ]
  )
}

export function updateProject(
  id: string,
  fields: {
    name?: string
    status?: ProjectStatus
    startDate?: string | null
    plannedEndDate?: string | null
    actualEndDate?: string | null
  },
  now: string
): void {
  const sets: string[] = []
  const params: (string | number | null)[] = []
  const push = (column: string, value: string | null) => {
    sets.push(`${column} = ?`)
    params.push(value)
  }

  if (fields.name !== undefined) push('name', fields.name)
  if (fields.status !== undefined) push('status', fields.status)
  if (fields.startDate !== undefined) push('start_date', fields.startDate)
  if (fields.plannedEndDate !== undefined) push('planned_end_date', fields.plannedEndDate)
  if (fields.actualEndDate !== undefined) push('actual_end_date', fields.actualEndDate)
  if (sets.length === 0) return

  sets.push('updated_at = ?')
  params.push(now)
  params.push(id)
  run(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`, params)
}

export function touchProject(id: string, now: string): void {
  run('UPDATE projects SET updated_at = ? WHERE id = ?', [now, id])
}

export function setDeleted(id: string, deleted: boolean, now: string): void {
  run('UPDATE projects SET deleted = ?, deleted_at = ?, updated_at = ? WHERE id = ?', [
    deleted ? 1 : 0,
    deleted ? now : null,
    now,
    id
  ])
}

export function purgeProject(id: string): void {
  run('DELETE FROM projects WHERE id = ?', [id])
}

export function listTrash(): TrashItem[] {
  const rows = all<{
    id: string
    name: string
    episodeTotal: number
    startDate: string | null
    deletedAt: string | null
  }>(
    `SELECT p.id,
            p.name,
            p.start_date AS startDate,
            p.deleted_at AS deletedAt,
            (SELECT COUNT(*) FROM episodes e WHERE e.project_id = p.id) AS episodeTotal
     FROM projects p
     WHERE p.deleted = 1
     ORDER BY p.deleted_at DESC`
  )
  return rows.map((row) => ({ ...row, episodeTotal: Number(row.episodeTotal ?? 0) }))
}

/** 项目详情：项目聚合 + 剧集 + 整剧工作 + 成员 */
export function findDetail(id: string): ProjectDetail | null {
  const summary = findSummary(id)
  if (!summary) return null
  const episodes = all<{
    id: string
    projectId: string
    episodeNo: number
    status: ProjectDetail['episodes'][number]['status']
    ownerId: string | null
    createdAt: string
    updatedAt: string
  }>(
    `SELECT id,
            project_id AS projectId,
            episode_no AS episodeNo,
            status,
            owner_id   AS ownerId,
            created_at AS createdAt,
            updated_at AS updatedAt
     FROM episodes
     WHERE project_id = ?
     ORDER BY episode_no ASC`,
    [id]
  )
  const tasks = all<ProjectDetail['tasks'][number]>(
    `SELECT task_key AS taskKey, status, updated_at AS updatedAt
     FROM project_tasks WHERE project_id = ?
     ORDER BY CASE task_key
                WHEN 'script' THEN 0
                WHEN 'prompt' THEN 1
                WHEN 'asset' THEN 2
                ELSE 3
              END`,
    [id]
  )
  return { ...summary, episodes, tasks }
}
