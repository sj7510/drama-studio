import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { closeDatabase, configureDatabase, initDatabase, one } from '../src/main/db'
import * as projectService from '../src/main/services/project-service'
import * as memberService from '../src/main/services/member-service'
import { todayISO } from '../src/shared/domain'

let workDir = ''

beforeEach(() => {
  workDir = mkdtempSync(join(tmpdir(), 'drama-studio-test-'))
  configureDatabase(join(workDir, 'data.db'))
  initDatabase()
})

afterEach(() => {
  closeDatabase()
  rmSync(workDir, { recursive: true, force: true })
})

function createProject(name = '测试剧集', episodeCount = 60) {
  return projectService.createProject({
    name,
    episodeCount,
    status: 'active',
    startDate: '2026-12-01',
    plannedEndDate: '2027-01-30',
    memberIds: []
  })
}

describe('新建项目', () => {
  it('自动生成剧集与四项整剧工作', () => {
    const { id } = createProject('《测试》', 60)
    const detail = projectService.getProjectDetail(id)

    expect(detail).not.toBeNull()
    expect(detail!.episodeTotal).toBe(60)
    expect(detail!.episodeDone).toBe(0)
    expect(detail!.episodes[0].status).toBe('canvas')
    expect(detail!.episodes[0].ownerId).toBeNull()
    expect(detail!.tasks).toHaveLength(4)
    expect(detail!.tasks.every((task) => task.status === 'todo')).toBe(true)
    expect(detail!.overallProgress).toBe(0)
  })

  it('拒绝空剧名与非法集数', () => {
    expect(() => createProject('   ', 10)).toThrow('剧名不能为空')
    expect(() => createProject('ok', 0)).toThrow()
    expect(() => createProject('ok', 501)).toThrow()
  })

  it('拒绝预计完成早于开始时间', () => {
    expect(() =>
      projectService.createProject({
        name: '时间错误',
        episodeCount: 10,
        status: 'plan',
        startDate: '2026-12-10',
        plannedEndDate: '2026-12-01',
        memberIds: []
      })
    ).toThrow('预计完成时间不能早于开始时间')
  })
})

describe('剧集状态与进度', () => {
  it('只有「完成」计入集完成度', () => {
    const { id } = createProject('进度剧', 10)
    projectService.updateEpisodeStatus(id, 1, 'done')
    projectService.updateEpisodeStatus(id, 2, 'done')
    projectService.updateEpisodeStatus(id, 3, 'revise')

    const detail = projectService.getProjectDetail(id)!
    expect(detail.episodeDone).toBe(2)
    expect(detail.episodeProgress).toBe(20)
    expect(detail.overallProgress).toBe(16)
  })

  it('修改状态会刷新最后更新时间', () => {
    const { id } = createProject('更新剧', 5)
    const before = projectService.getProjectDetail(id)!.episodes[0].updatedAt
    const updated = projectService.updateEpisodeStatus(id, 1, 'gen')
    expect(updated.status).toBe('gen')
    expect(updated.updatedAt >= before).toBe(true)
  })

  it('整剧工作完成后参与综合进度', () => {
    const { id } = createProject('工作剧', 10)
    projectService.updateTaskStatus(id, 'script', 'done')
    projectService.updateTaskStatus(id, 'prompt', 'done')
    const detail = projectService.getProjectDetail(id)!
    expect(detail.taskDone).toBe(2)
    expect(detail.taskProgress).toBe(50)
    expect(detail.overallProgress).toBe(10)
  })
})

describe('追加集数', () => {
  it('在末尾追加并保持编号连续', () => {
    const { id } = createProject('追加剧', 60)
    const result = projectService.appendEpisodes(id, 5)
    expect(result.episodeTotal).toBe(65)
    const detail = projectService.getProjectDetail(id)!
    expect(detail.episodes[64].episodeNo).toBe(65)
    expect(new Set(detail.episodes.map((episode) => episode.episodeNo)).size).toBe(65)
  })

  it('超过单项目上限时报错', () => {
    const { id } = createProject('上限剧', 495)
    expect(() => projectService.appendEpisodes(id, 10)).toThrow('单项目剧集上限')
  })
})

describe('成员删除级联', () => {
  it('解除关联并把负责人置为未分配', () => {
    const member = memberService.createMember({ name: '王强', role: '生成', color: '#3B6FE0' })
    const { id } = createProject('成员剧', 10)
    projectService.updateProject(id, { memberIds: [member.id] })
    projectService.updateEpisodeOwner(id, 3, member.id)

    const impact = memberService.getMemberImpact(member.id)
    expect(impact.projectNames).toEqual(['成员剧'])
    expect(impact.episodeCount).toBe(1)

    memberService.deleteMember(member.id)

    const detail = projectService.getProjectDetail(id)!
    expect(detail.members).toHaveLength(0)
    expect(detail.episodes[2].ownerId).toBeNull()
    expect(memberService.listMembers()).toHaveLength(0)
    expect(one<{ c: number }>('SELECT COUNT(*) AS c FROM project_members')!.c).toBe(0)
  })
})

describe('回收站', () => {
  it('软删除后不参与列表与统计，恢复后回来', () => {
    const { id } = createProject('回收剧', 12)
    projectService.softDeleteProject(id)

    expect(projectService.listProjects()).toHaveLength(0)
    expect(projectService.getDashboard().totalEpisodes).toBe(0)
    expect(projectService.listTrash()).toHaveLength(1)

    projectService.restoreProject(id)
    expect(projectService.listProjects()).toHaveLength(1)
    expect(projectService.listTrash()).toHaveLength(0)
  })

  it('彻底删除会级联清理剧集与工作项', () => {
    const { id } = createProject('彻底删剧', 8)
    projectService.softDeleteProject(id)
    projectService.purgeProject(id)

    expect(projectService.getProjectDetail(id)).toBeNull()
    expect(one<{ c: number }>('SELECT COUNT(*) AS c FROM episodes')!.c).toBe(0)
    expect(one<{ c: number }>('SELECT COUNT(*) AS c FROM project_tasks')!.c).toBe(0)
  })
})

describe('项目状态与完成时间', () => {
  it('状态改为已完成时自动补实际完成时间', () => {
    const { id } = createProject('完成剧', 6)
    projectService.updateProject(id, { status: 'done' })
    const detail = projectService.getProjectDetail(id)!
    expect(detail.status).toBe('done')
    expect(detail.actualEndDate).toBe(todayISO())
  })
})
