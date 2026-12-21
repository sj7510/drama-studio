import { all, one, run } from '../index'
import type {
  MemberDto,
  MemberImpact,
  MemberSummary,
  CreateMemberInput,
  UpdateMemberInput
} from '../../../shared/types'

interface MemberAggRow extends MemberDto {
  episodeCount: number
}

export function list(): MemberSummary[] {
  const rows = all<MemberAggRow>(
    `SELECT m.id,
            m.name,
            m.role,
            m.color,
            m.created_at AS createdAt,
            m.updated_at AS updatedAt,
            (SELECT COUNT(*)
               FROM episodes e
               JOIN projects p ON p.id = e.project_id
              WHERE e.owner_id = m.id AND p.deleted = 0) AS episodeCount
     FROM members m
     ORDER BY m.created_at ASC, m.rowid ASC`
  )
  const links = all<{ memberId: string; projectName: string }>(
    `SELECT pm.member_id AS memberId, p.name AS projectName
     FROM project_members pm
     JOIN projects p ON p.id = pm.project_id
     WHERE p.deleted = 0
     ORDER BY p.created_at DESC`
  )
  const nameMap = new Map<string, string[]>()
  for (const link of links) {
    const names = nameMap.get(link.memberId) ?? []
    names.push(link.projectName)
    nameMap.set(link.memberId, names)
  }
  return rows.map((row) => {
    const projectNames = nameMap.get(row.id) ?? []
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      color: row.color,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      episodeCount: Number(row.episodeCount ?? 0),
      projectNames,
      projectCount: projectNames.length
    }
  })
}

export function findById(id: string): MemberDto | null {
  return one<MemberDto>(
    `SELECT id, name, role, color, created_at AS createdAt, updated_at AS updatedAt
     FROM members WHERE id = ?`,
    [id]
  )
}

export function exists(id: string): boolean {
  const row = one<{ c: number }>('SELECT COUNT(*) AS c FROM members WHERE id = ?', [id])
  return Number(row?.c ?? 0) > 0
}

export function insertMember(id: string, input: CreateMemberInput, now: string): void {
  run(
    'INSERT INTO members (id, name, role, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, input.name, input.role, input.color, now, now]
  )
}

export function updateMember(id: string, patch: UpdateMemberInput, now: string): void {
  const sets: string[] = []
  const params: (string | number | null)[] = []
  if (patch.name !== undefined) {
    sets.push('name = ?')
    params.push(patch.name)
  }
  if (patch.role !== undefined) {
    sets.push('role = ?')
    params.push(patch.role)
  }
  if (patch.color !== undefined) {
    sets.push('color = ?')
    params.push(patch.color)
  }
  if (sets.length === 0) return
  sets.push('updated_at = ?')
  params.push(now)
  params.push(id)
  run(`UPDATE members SET ${sets.join(', ')} WHERE id = ?`, params)
}

/** 删除成员：解除项目关联 → 清空剧集负责人（含回收站项目）→ 删除成员 */
export function deleteMemberCascade(id: string): void {
  run('DELETE FROM project_members WHERE member_id = ?', [id])
  run('UPDATE episodes SET owner_id = NULL WHERE owner_id = ?', [id])
  run('DELETE FROM members WHERE id = ?', [id])
}

export function impact(id: string): MemberImpact {
  const member = findById(id)
  if (!member) throw new Error('成员不存在')
  const activeProjects = all<{ name: string }>(
    `SELECT p.name AS name
     FROM project_members pm
     JOIN projects p ON p.id = pm.project_id
     WHERE pm.member_id = ? AND p.deleted = 0
     ORDER BY p.created_at DESC`,
    [id]
  )
  const episodeRow = one<{ c: number }>(
    `SELECT COUNT(*) AS c
     FROM episodes e
     JOIN projects p ON p.id = e.project_id
     WHERE e.owner_id = ? AND p.deleted = 0`,
    [id]
  )
  const trashRow = one<{ c: number }>(
    `SELECT COUNT(*) AS c
     FROM project_members pm
     JOIN projects p ON p.id = pm.project_id
     WHERE pm.member_id = ? AND p.deleted = 1`,
    [id]
  )
  return {
    memberName: member.name,
    projectNames: activeProjects.map((row) => row.name),
    episodeCount: Number(episodeRow?.c ?? 0),
    trashProjectCount: Number(trashRow?.c ?? 0)
  }
}

export function setProjectMembers(projectId: string, memberIds: string[]): void {
  run('DELETE FROM project_members WHERE project_id = ?', [projectId])
  for (const memberId of memberIds) {
    run('INSERT OR IGNORE INTO project_members (project_id, member_id) VALUES (?, ?)', [
      projectId,
      memberId
    ])
  }
}
