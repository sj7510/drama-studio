import { all, run } from '../index'
import type { ProjectTaskDto, TaskKey, TaskStatus } from '../../../shared/types'
import { PROJECT_TASKS } from '../../../shared/domain'

export function listByProject(projectId: string): ProjectTaskDto[] {
  return all<ProjectTaskDto>(
    `SELECT task_key AS taskKey, status, updated_at AS updatedAt
     FROM project_tasks
     WHERE project_id = ?
     ORDER BY CASE task_key
                WHEN 'script' THEN 0
                WHEN 'prompt' THEN 1
                WHEN 'asset' THEN 2
                ELSE 3
              END`,
    [projectId]
  )
}

export function updateStatus(
  projectId: string,
  taskKey: TaskKey,
  status: TaskStatus,
  now: string
): void {
  run('UPDATE project_tasks SET status = ?, updated_at = ? WHERE project_id = ? AND task_key = ?', [
    status,
    now,
    projectId,
    taskKey
  ])
}

/** 新建项目时插入固定四项工作 */
export function insertDefaults(
  projectId: string,
  now: string,
  makeId: () => string
): void {
  for (const task of PROJECT_TASKS) {
    run(
      `INSERT INTO project_tasks (id, project_id, task_key, status, updated_at)
       VALUES (?, ?, ?, 'todo', ?)`,
      [makeId(), projectId, task.key, now]
    )
  }
}
