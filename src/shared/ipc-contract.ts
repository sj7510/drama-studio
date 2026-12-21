import type {
  CreateMemberInput,
  CreateProjectInput,
  DashboardSummary,
  EpisodeDto,
  EpisodeStatus,
  MemberImpact,
  MemberSummary,
  ProjectDetail,
  ProjectSummary,
  ProjectTaskDto,
  TaskKey,
  TaskStatus,
  TrashItem,
  UpdateMemberInput,
  UpdateProjectInput
} from './types'

export const IPC = {
  projectsList: 'projects:list',
  projectsGet: 'projects:get',
  projectsCreate: 'projects:create',
  projectsUpdate: 'projects:update',
  projectsSoftDelete: 'projects:softDelete',
  projectsListTrash: 'projects:listTrash',
  projectsRestore: 'projects:restore',
  projectsPurge: 'projects:purge',
  projectsAppendEpisodes: 'projects:appendEpisodes',
  episodesUpdateStatus: 'episodes:updateStatus',
  episodesUpdateOwner: 'episodes:updateOwner',
  episodesBatchUpdateOwner: 'episodes:batchUpdateOwner',
  tasksUpdate: 'tasks:update',
  membersList: 'members:list',
  membersCreate: 'members:create',
  membersUpdate: 'members:update',
  membersImpact: 'members:impact',
  membersDelete: 'members:delete',
  dashboardSummary: 'dashboard:summary',
  systemBackup: 'system:backup',
  systemOpenDataDir: 'system:openDataDir'
} as const

export type IpcResult<T> = { ok: true; data: T } | { ok: false; message: string }

export interface DramaApi {
  projects: {
    list(keyword?: string): Promise<IpcResult<ProjectSummary[]>>
    get(id: string): Promise<IpcResult<ProjectDetail | null>>
    create(input: CreateProjectInput): Promise<IpcResult<{ id: string }>>
    update(id: string, patch: UpdateProjectInput): Promise<IpcResult<boolean>>
    softDelete(id: string): Promise<IpcResult<boolean>>
    listTrash(): Promise<IpcResult<TrashItem[]>>
    restore(id: string): Promise<IpcResult<boolean>>
    purge(id: string): Promise<IpcResult<boolean>>
    appendEpisodes(id: string, count: number): Promise<IpcResult<{ episodeTotal: number }>>
  }
  episodes: {
    updateStatus(
      projectId: string,
      episodeNo: number,
      status: EpisodeStatus
    ): Promise<IpcResult<EpisodeDto>>
    updateOwner(
      projectId: string,
      episodeNo: number,
      ownerId: string | null
    ): Promise<IpcResult<EpisodeDto>>
    batchUpdateOwner(
      projectId: string,
      episodeNos: number[],
      ownerId: string | null
    ): Promise<IpcResult<{ updated: number }>>
  }
  tasks: {
    update(
      projectId: string,
      taskKey: TaskKey,
      status: TaskStatus
    ): Promise<IpcResult<ProjectTaskDto[]>>
  }
  members: {
    list(): Promise<IpcResult<MemberSummary[]>>
    create(input: CreateMemberInput): Promise<IpcResult<{ id: string }>>
    update(id: string, patch: UpdateMemberInput): Promise<IpcResult<boolean>>
    impact(id: string): Promise<IpcResult<MemberImpact>>
    delete(id: string): Promise<IpcResult<boolean>>
  }
  dashboard: {
    summary(): Promise<IpcResult<DashboardSummary>>
  }
  system: {
    backup(): Promise<IpcResult<{ canceled: boolean; path?: string }>>
    openDataDir(): Promise<IpcResult<boolean>>
  }
}
