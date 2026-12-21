export type ProjectStatus = 'plan' | 'active' | 'done' | 'paused'
export type EpisodeStatus = 'canvas' | 'gen' | 'edit' | 'revise' | 'done'
export type TaskKey = 'script' | 'prompt' | 'asset' | 'delivery'
export type TaskStatus = 'todo' | 'doing' | 'done'

export interface MemberDto {
  id: string
  name: string
  role: string
  color: string
  createdAt: string
  updatedAt: string
}

/** 成员 + 统计信息（成员列表页使用） */
export interface MemberSummary extends MemberDto {
  projectNames: string[]
  projectCount: number
  episodeCount: number
}

export interface MemberBrief {
  id: string
  name: string
  color: string
}

export interface EpisodeDto {
  id: string
  projectId: string
  episodeNo: number
  status: EpisodeStatus
  ownerId: string | null
  createdAt: string
  updatedAt: string
}

export interface ProjectTaskDto {
  taskKey: TaskKey
  status: TaskStatus
  updatedAt: string
}

/** 项目列表/仪表盘使用的聚合视图 */
export interface ProjectSummary {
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
  episodeProgress: number
  taskProgress: number
  overallProgress: number
  members: MemberBrief[]
}

export interface ProjectDetail extends ProjectSummary {
  episodes: EpisodeDto[]
  tasks: ProjectTaskDto[]
}

export interface TrashItem {
  id: string
  name: string
  episodeTotal: number
  startDate: string | null
  deletedAt: string | null
}

export interface DashboardSummary {
  activeCount: number
  totalEpisodes: number
  doneEpisodes: number
  avgProgress: number
  projects: ProjectSummary[]
}

export interface CreateProjectInput {
  name: string
  episodeCount: number
  status: ProjectStatus
  startDate: string | null
  plannedEndDate: string | null
  memberIds: string[]
}

export interface UpdateProjectInput {
  name?: string
  status?: ProjectStatus
  startDate?: string | null
  plannedEndDate?: string | null
  actualEndDate?: string | null
  memberIds?: string[]
}

export interface MemberImpact {
  memberName: string
  projectNames: string[]
  episodeCount: number
  trashProjectCount: number
}

export interface CreateMemberInput {
  name: string
  role: string
  color: string
}

export interface UpdateMemberInput {
  name?: string
  role?: string
  color?: string
}
