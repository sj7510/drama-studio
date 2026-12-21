import { IPC } from '../../shared/ipc-contract'
import type {
  CreateMemberInput,
  CreateProjectInput,
  UpdateMemberInput,
  UpdateProjectInput
} from '../../shared/types'
import { asNumber, asOptionalString, asString, handle } from './register'
import * as projectService from '../services/project-service'
import * as memberService from '../services/member-service'
import { backupDatabase, openDataDirectory } from '../services/backup-service'

/** 全部 IPC 通道注册集中在这里，便于一眼看清渲染进程能做什么 */
export function registerIpcHandlers(): void {
  handle(IPC.projectsList, (keyword) => projectService.listProjects(asOptionalString(keyword)))

  handle(IPC.projectsGet, (id) => projectService.getProjectDetail(asString(id, '项目 ID')))

  handle(IPC.projectsCreate, (input) =>
    projectService.createProject(input as CreateProjectInput)
  )

  handle(IPC.projectsUpdate, (id, patch) => {
    projectService.updateProject(asString(id, '项目 ID'), patch as UpdateProjectInput)
    return true
  })

  handle(IPC.projectsSoftDelete, (id) => {
    projectService.softDeleteProject(asString(id, '项目 ID'))
    return true
  })

  handle(IPC.projectsListTrash, () => projectService.listTrash())

  handle(IPC.projectsRestore, (id) => {
    projectService.restoreProject(asString(id, '项目 ID'))
    return true
  })

  handle(IPC.projectsPurge, (id) => {
    projectService.purgeProject(asString(id, '项目 ID'))
    return true
  })

  handle(IPC.projectsAppendEpisodes, (id, count) =>
    projectService.appendEpisodes(asString(id, '项目 ID'), asNumber(count, '追加集数'))
  )

  handle(IPC.episodesUpdateStatus, (projectId, episodeNo, status) =>
    projectService.updateEpisodeStatus(
      asString(projectId, '项目 ID'),
      asNumber(episodeNo, '集数'),
      asString(status, '状态')
    )
  )

  handle(IPC.episodesUpdateOwner, (projectId, episodeNo, ownerId) =>
    projectService.updateEpisodeOwner(
      asString(projectId, '项目 ID'),
      asNumber(episodeNo, '集数'),
      ownerId === null || ownerId === undefined ? null : asString(ownerId, '负责人')
    )
  )

  handle(IPC.episodesBatchUpdateOwner, (projectId, episodeNos, ownerId) =>
    projectService.batchUpdateEpisodeOwners(
      asString(projectId, '项目 ID'),
      episodeNos,
      ownerId === null || ownerId === undefined ? null : asString(ownerId, '负责人')
    )
  )

  handle(IPC.tasksUpdate, (projectId, taskKey, status) =>
    projectService.updateTaskStatus(
      asString(projectId, '项目 ID'),
      asString(taskKey, '工作项'),
      asString(status, '工作状态')
    )
  )

  handle(IPC.membersList, () => memberService.listMembers())

  handle(IPC.membersCreate, (input) => memberService.createMember(input as CreateMemberInput))

  handle(IPC.membersUpdate, (id, patch) => {
    memberService.updateMember(asString(id, '成员 ID'), patch as UpdateMemberInput)
    return true
  })

  handle(IPC.membersImpact, (id) => memberService.getMemberImpact(asString(id, '成员 ID')))

  handle(IPC.membersDelete, (id) => {
    memberService.deleteMember(asString(id, '成员 ID'))
    return true
  })

  handle(IPC.dashboardSummary, () => projectService.getDashboard())

  handle(IPC.systemBackup, () => backupDatabase())

  handle(IPC.systemOpenDataDir, () => {
    openDataDirectory()
    return true
  })
}
