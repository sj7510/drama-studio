import { transaction } from '../db'
import { newId, nowISO } from '../util/id'
import {
  isEpisodeStatus,
  isProjectStatus,
  isTaskKey,
  isTaskStatus,
  todayISO
} from '../../shared/domain'
import type {
  CreateProjectInput,
  DashboardSummary,
  EpisodeDto,
  ProjectDetail,
  ProjectSummary,
  ProjectStatus,
  ProjectTaskDto,
  TrashItem,
  UpdateProjectInput
} from '../../shared/types'
import * as projectRepo from '../db/repo/projects'
import * as episodeRepo from '../db/repo/episodes'
import * as taskRepo from '../db/repo/tasks'
import * as memberRepo from '../db/repo/members'

/** 单项目剧集上限，用于校验新建与追加 */
export const MAX_EPISODE_TOTAL = 500
export const MAX_APPEND_COUNT = 200

function normalizeName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name) throw new Error('剧名不能为空')
  if (name.length > 80) throw new Error('剧名不能超过 80 个字符')
  return name
}

function normalizeDate(value: unknown, label: string): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label}格式不正确`)
  }
  return value
}

function normalizeStatus(value: unknown): ProjectStatus {
  if (!isProjectStatus(value)) throw new Error('项目状态不正确')
  return value
}

function normalizeMemberIds(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const ids = value.filter((item): item is string => typeof item === 'string' && item.length > 0)
  return [...new Set(ids)].filter((id) => memberRepo.exists(id))
}

function assertDateOrder(startDate: string | null, plannedEndDate: string | null): void {
  if (startDate && plannedEndDate && plannedEndDate < startDate) {
    throw new Error('预计完成时间不能早于开始时间')
  }
}

export function createProject(input: CreateProjectInput): { id: string } {
  const name = normalizeName(input.name)
  const episodeCount = Number(input.episodeCount)
  if (!Number.isInteger(episodeCount) || episodeCount < 1 || episodeCount > MAX_EPISODE_TOTAL) {
    throw new Error(`集数需为 1 ~ ${MAX_EPISODE_TOTAL} 之间的整数`)
  }
  const status = normalizeStatus(input.status)
  const startDate = normalizeDate(input.startDate, '开始时间')
  const plannedEndDate = normalizeDate(input.plannedEndDate, '预计完成时间')
  assertDateOrder(startDate, plannedEndDate)
  const memberIds = normalizeMemberIds(input.memberIds)

  const id = newId()
  const now = nowISO()

  transaction(() => {
    projectRepo.insertProject({
      id,
      name,
      status,
      startDate,
      plannedEndDate,
      actualEndDate: null,
      now
    })
    episodeRepo.insertRange(id, 1, episodeCount, 'canvas', now, newId)
    taskRepo.insertDefaults(id, now, newId)
    memberRepo.setProjectMembers(id, memberIds)
  })

  return { id }
}

export function updateProject(id: string, patch: UpdateProjectInput): void {
  const current = projectRepo.findSummary(id)
  if (!current) throw new Error('项目不存在')

  const fields: {
    name?: string
    status?: ProjectStatus
    startDate?: string | null
    plannedEndDate?: string | null
    actualEndDate?: string | null
  } = {}

  if (patch.name !== undefined) fields.name = normalizeName(patch.name)
  if (patch.status !== undefined) fields.status = normalizeStatus(patch.status)
  if (patch.startDate !== undefined) fields.startDate = normalizeDate(patch.startDate, '开始时间')
  if (patch.plannedEndDate !== undefined) {
    fields.plannedEndDate = normalizeDate(patch.plannedEndDate, '预计完成时间')
  }
  if (patch.actualEndDate !== undefined) {
    fields.actualEndDate = normalizeDate(patch.actualEndDate, '实际完成时间')
  }

  const nextStart = fields.startDate !== undefined ? fields.startDate : current.startDate
  const nextPlanned =
    fields.plannedEndDate !== undefined ? fields.plannedEndDate : current.plannedEndDate
  assertDateOrder(nextStart, nextPlanned)

  // 状态改为「已完成」且未填实际完成时间时，自动补当天
  if (fields.status === 'done' && fields.actualEndDate === undefined && !current.actualEndDate) {
    fields.actualEndDate = todayISO()
  }

  const memberIds = patch.memberIds !== undefined ? normalizeMemberIds(patch.memberIds) : undefined
  const now = nowISO()

  transaction(() => {
    projectRepo.updateProject(id, fields, now)
    if (memberIds !== undefined) memberRepo.setProjectMembers(id, memberIds)
  })
}

/** 追加集数：只允许在末尾增加，不允许减少 */
export function appendEpisodes(id: string, count: number): { episodeTotal: number } {
  const value = Number(count)
  if (!Number.isInteger(value) || value < 1 || value > MAX_APPEND_COUNT) {
    throw new Error(`一次最多追加 ${MAX_APPEND_COUNT} 集`)
  }
  const current = projectRepo.findSummary(id)
  if (!current) throw new Error('项目不存在')
  if (current.episodeTotal + value > MAX_EPISODE_TOTAL) {
    throw new Error(`单项目剧集上限为 ${MAX_EPISODE_TOTAL} 集`)
  }

  const now = nowISO()
  const startNo = episodeRepo.maxEpisodeNo(id) + 1

  transaction(() => {
    episodeRepo.insertRange(id, startNo, value, 'canvas', now, newId)
    projectRepo.touchProject(id, now)
  })

  return { episodeTotal: episodeRepo.countByProject(id) }
}

export function softDeleteProject(id: string): void {
  if (!projectRepo.exists(id)) throw new Error('项目不存在')
  projectRepo.setDeleted(id, true, nowISO())
}

export function restoreProject(id: string): void {
  if (!projectRepo.exists(id)) throw new Error('项目不存在')
  projectRepo.setDeleted(id, false, nowISO())
}

export function purgeProject(id: string): void {
  if (!projectRepo.isDeleted(id)) throw new Error('只能彻底删除回收站中的项目')
  transaction(() => {
    projectRepo.purgeProject(id)
  })
}

export function getProjectDetail(id: string): ProjectDetail | null {
  return projectRepo.findDetail(id)
}

export function listProjects(keyword?: string): ProjectSummary[] {
  return projectRepo.listActive(keyword)
}

export function listTrash(): TrashItem[] {
  return projectRepo.listTrash()
}

export function getDashboard(): DashboardSummary {
  const projects = projectRepo.listActive()
  const totalEpisodes = projects.reduce((sum, item) => sum + item.episodeTotal, 0)
  const doneEpisodes = projects.reduce((sum, item) => sum + item.episodeDone, 0)
  const avgProgress = projects.length
    ? Math.round(projects.reduce((sum, item) => sum + item.overallProgress, 0) / projects.length)
    : 0
  return {
    activeCount: projects.filter((item) => item.status === 'active').length,
    totalEpisodes,
    doneEpisodes,
    avgProgress,
    projects
  }
}

export function updateEpisodeStatus(
  projectId: string,
  episodeNo: number,
  status: string
): EpisodeDto {
  const project = projectRepo.findSummary(projectId)
  if (!project) throw new Error('项目不存在')
  const no = Number(episodeNo)
  if (!Number.isInteger(no) || no < 1) throw new Error('集数不正确')
  if (!isEpisodeStatus(status)) throw new Error('剧集状态不正确')
  const now = nowISO()
  const updated = episodeRepo.updateStatus(projectId, no, status, now)
  if (!updated) throw new Error(`第 ${no} 集不存在`)
  projectRepo.touchProject(projectId, now)
  return updated
}

export function updateEpisodeOwner(
  projectId: string,
  episodeNo: number,
  ownerId: string | null
): EpisodeDto {
  const project = projectRepo.findSummary(projectId)
  if (!project) throw new Error('项目不存在')
  const no = Number(episodeNo)
  if (!Number.isInteger(no) || no < 1) throw new Error('集数不正确')
  const next = ownerId === '' ? null : ownerId
  if (next !== null && !memberRepo.exists(next)) throw new Error('负责人不存在')
  const now = nowISO()
  const updated = episodeRepo.updateOwner(projectId, no, next, now)
  if (!updated) throw new Error(`第 ${no} 集不存在`)
  projectRepo.touchProject(projectId, now)
  return updated
}

export function batchUpdateEpisodeOwners(
  projectId: string,
  episodeNos: unknown,
  ownerId: string | null
): { updated: number } {
  const project = projectRepo.findSummary(projectId)
  if (!project) throw new Error('项目不存在')
  if (!Array.isArray(episodeNos)) throw new Error('集数列表不正确')
  const cleanNos = [...new Set(
    episodeNos
      .map((item) => Number(item))
      .filter((no) => Number.isInteger(no) && no >= 1)
  )]
  if (cleanNos.length === 0) throw new Error('请选择至少一集')
  if (cleanNos.length > 500) throw new Error('单次批量分配最多支持 500 集')
  const next = ownerId === '' ? null : ownerId
  if (next !== null && !memberRepo.exists(next)) throw new Error('负责人不存在')
  const now = nowISO()
  let updated = 0
  transaction(() => {
    updated = episodeRepo.batchUpdateOwner(projectId, cleanNos, next, now)
    projectRepo.touchProject(projectId, now)
  })
  return { updated }
}

export function updateTaskStatus(
  projectId: string,
  taskKey: string,
  status: string
): ProjectTaskDto[] {
  const project = projectRepo.findSummary(projectId)
  if (!project) throw new Error('项目不存在')
  if (!isTaskKey(taskKey)) throw new Error('工作项不正确')
  if (!isTaskStatus(status)) throw new Error('工作状态不正确')
  const now = nowISO()
  taskRepo.updateStatus(projectId, taskKey, status, now)
  projectRepo.touchProject(projectId, now)
  return taskRepo.listByProject(projectId)
}
