import { all, one, run } from '../index'
import type { EpisodeDto, EpisodeStatus } from '../../../shared/types'

interface EpisodeRow extends EpisodeDto {}

const SELECT = `
  SELECT id,
         project_id AS projectId,
         episode_no AS episodeNo,
         status,
         owner_id   AS ownerId,
         created_at AS createdAt,
         updated_at AS updatedAt
  FROM episodes
`

export function listByProject(projectId: string): EpisodeDto[] {
  return all<EpisodeRow>(`${SELECT} WHERE project_id = ? ORDER BY episode_no ASC`, [projectId])
}

export function findByNo(projectId: string, episodeNo: number): EpisodeDto | null {
  return one<EpisodeRow>(`${SELECT} WHERE project_id = ? AND episode_no = ?`, [
    projectId,
    episodeNo
  ])
}

export function updateStatus(
  projectId: string,
  episodeNo: number,
  status: EpisodeStatus,
  now: string
): EpisodeDto | null {
  run('UPDATE episodes SET status = ?, updated_at = ? WHERE project_id = ? AND episode_no = ?', [
    status,
    now,
    projectId,
    episodeNo
  ])
  return findByNo(projectId, episodeNo)
}

export function updateOwner(
  projectId: string,
  episodeNo: number,
  ownerId: string | null,
  now: string
): EpisodeDto | null {
  run('UPDATE episodes SET owner_id = ?, updated_at = ? WHERE project_id = ? AND episode_no = ?', [
    ownerId,
    now,
    projectId,
    episodeNo
  ])
  return findByNo(projectId, episodeNo)
}

export function maxEpisodeNo(projectId: string): number {
  const row = one<{ maxNo: number | null }>(
    'SELECT MAX(episode_no) AS maxNo FROM episodes WHERE project_id = ?',
    [projectId]
  )
  return Number(row?.maxNo ?? 0)
}

export function countByProject(projectId: string): number {
  const row = one<{ c: number }>('SELECT COUNT(*) AS c FROM episodes WHERE project_id = ?', [
    projectId
  ])
  return Number(row?.c ?? 0)
}

/** 批量设置多集负责人，返回实际更新的行数 */
export function batchUpdateOwner(
  projectId: string,
  episodeNos: number[],
  ownerId: string | null,
  now: string
): number {
  if (episodeNos.length === 0) return 0
  const placeholders = episodeNos.map(() => '?').join(',')
  const sql = `UPDATE episodes SET owner_id = ?, updated_at = ?
               WHERE project_id = ? AND episode_no IN (${placeholders})`
  const params: (string | number | null)[] = [ownerId, now, projectId, ...episodeNos]
  return run(sql, params).changes
}

export function insertRange(
  projectId: string,
  startNo: number,
  count: number,
  status: EpisodeStatus,
  now: string,
  makeId: () => string
): void {
  const statement = `
    INSERT INTO episodes (id, project_id, episode_no, status, owner_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, NULL, ?, ?)
  `
  for (let offset = 0; offset < count; offset++) {
    run(statement, [makeId(), projectId, startNo + offset, status, now, now])
  }
}
