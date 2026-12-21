import type { EpisodeStatus, ProjectStatus, TaskKey, TaskStatus } from './types'

export interface StatusMeta<T extends string> {
  value: T
  label: string
  color: string
  bg: string
}

/** 剧集状态：仅 done 计入完成 */
export const EPISODE_STATUS_META: StatusMeta<EpisodeStatus>[] = [
  { value: 'canvas', label: '画布制作', color: '#7C5CF5', bg: '#EFEBFF' },
  { value: 'gen', label: '生成', color: '#2F80ED', bg: '#E7F1FE' },
  { value: 'edit', label: '剪辑', color: '#C8811A', bg: '#FCF2DF' },
  { value: 'revise', label: '修改', color: '#D9483B', bg: '#FBEAE8' },
  { value: 'done', label: '完成', color: '#2E9E6B', bg: '#E6F6EF' }
]

export const PROJECT_STATUS_META: StatusMeta<ProjectStatus>[] = [
  { value: 'plan', label: '筹备中', color: '#2F5FCB', bg: '#EDF2FE' },
  { value: 'active', label: '制作中', color: '#12658C', bg: '#E6F4FB' },
  { value: 'done', label: '已完成', color: '#1F7A52', bg: '#E7F6EE' },
  { value: 'paused', label: '已暂停', color: '#9A6212', bg: '#FDF3E2' }
]

export const TASK_STATUS_META: StatusMeta<TaskStatus>[] = [
  { value: 'todo', label: '未开始', color: '#667085', bg: '#F2F4F7' },
  { value: 'doing', label: '进行中', color: '#2F5FCB', bg: '#EDF2FE' },
  { value: 'done', label: '已完成', color: '#1F7A52', bg: '#E7F6EE' }
]

/** 整部剧固定四项工作 */
export const PROJECT_TASKS: { key: TaskKey; label: string }[] = [
  { key: 'script', label: '剧本润色' },
  { key: 'prompt', label: '剧本解析提示词' },
  { key: 'asset', label: '资产生成' },
  { key: 'delivery', label: '交付材料' }
]

/** 综合进度权重：集完成度 80% + 整剧工作 20% */
export const WEIGHT_EPISODE = 0.8
export const WEIGHT_TASK = 0.2

export const MEMBER_COLORS = ['#3B6FE0', '#0E9F8C', '#C8811A', '#D9483B', '#7C5CF5', '#2F80ED']

export function episodeStatusMeta(value: EpisodeStatus): StatusMeta<EpisodeStatus> {
  return EPISODE_STATUS_META.find((m) => m.value === value) ?? EPISODE_STATUS_META[0]
}

export function projectStatusMeta(value: ProjectStatus): StatusMeta<ProjectStatus> {
  return PROJECT_STATUS_META.find((m) => m.value === value) ?? PROJECT_STATUS_META[0]
}

export function taskStatusMeta(value: TaskStatus): StatusMeta<TaskStatus> {
  return TASK_STATUS_META.find((m) => m.value === value) ?? TASK_STATUS_META[0]
}

export function taskLabel(key: TaskKey): string {
  return PROJECT_TASKS.find((t) => t.key === key)?.label ?? key
}

export function isEpisodeStatus(value: unknown): value is EpisodeStatus {
  return EPISODE_STATUS_META.some((m) => m.value === value)
}

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return PROJECT_STATUS_META.some((m) => m.value === value)
}

export function isTaskKey(value: unknown): value is TaskKey {
  return PROJECT_TASKS.some((t) => t.key === value)
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return TASK_STATUS_META.some((m) => m.value === value)
}

/** 百分比取整，分母为 0 时返回 0 */
export function percent(part: number, total: number): number {
  if (!total || total <= 0) return 0
  return Math.round((part / total) * 100)
}

/** 综合进度 = 集完成度 × 80% + 整剧工作完成度 × 20% */
export function overallProgress(episodePercent: number, taskPercent: number): number {
  return Math.round(episodePercent * WEIGHT_EPISODE + taskPercent * WEIGHT_TASK)
}

export function buildProgress(episodeDone: number, episodeTotal: number, taskDone: number) {
  const episodeProgress = percent(episodeDone, episodeTotal)
  const taskProgress = percent(taskDone, PROJECT_TASKS.length)
  return {
    episodeProgress,
    taskProgress,
    overallProgress: overallProgress(episodeProgress, taskProgress)
  }
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

/** 本地今天，格式 YYYY-MM-DD（避免 toISOString 的时区偏移） */
export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 业务日期（YYYY-MM-DD）直接展示，空值返回占位 */
export function formatDate(value: string | null | undefined): string {
  return value && value.length >= 10 ? value.slice(0, 10) : '—'
}

/** 时间戳转本地 MM-DD HH:mm */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 距预计完成日期还剩多少天，负数表示超期 */
export function daysRemaining(plannedEndDate: string | null | undefined): number | null {
  if (!plannedEndDate) return null
  const parts = plannedEndDate.slice(0, 10).split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
  const target = new Date(parts[0], parts[1] - 1, parts[2])
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export interface DeadlineInfo {
  text: string
  tone: 'muted' | 'danger'
}

export function deadlineInfo(
  plannedEndDate: string | null | undefined,
  status: ProjectStatus
): DeadlineInfo {
  if (status === 'done') return { text: '已完成', tone: 'muted' }
  const days = daysRemaining(plannedEndDate)
  if (days === null) return { text: '', tone: 'muted' }
  if (days < 0) return { text: `已超期 ${-days} 天`, tone: 'danger' }
  return { text: `剩余 ${days} 天`, tone: 'muted' }
}
