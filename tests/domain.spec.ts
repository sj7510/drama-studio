import { describe, expect, it } from 'vitest'
import {
  buildProgress,
  deadlineInfo,
  formatDate,
  formatDateTime,
  overallProgress,
  percent,
  todayISO
} from '../src/shared/domain'

function dateOffset(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

describe('进度计算', () => {
  it('百分比取整，总数为 0 时返回 0', () => {
    expect(percent(1, 3)).toBe(33)
    expect(percent(60, 60)).toBe(100)
    expect(percent(0, 60)).toBe(0)
    expect(percent(5, 0)).toBe(0)
  })

  it('综合进度 = 集完成度 80% + 整剧工作 20%', () => {
    expect(overallProgress(100, 100)).toBe(100)
    expect(overallProgress(50, 50)).toBe(50)
    expect(overallProgress(45, 50)).toBe(46)
    expect(overallProgress(0, 0)).toBe(0)
  })

  it('buildProgress 同时给出三个进度', () => {
    const result = buildProgress(27, 60, 2)
    expect(result.episodeProgress).toBe(45)
    expect(result.taskProgress).toBe(50)
    expect(result.overallProgress).toBe(46)
  })

  it('集数为 0 时集完成度为 0，综合进度只受整剧工作影响', () => {
    const result = buildProgress(0, 0, 4)
    expect(result.episodeProgress).toBe(0)
    expect(result.taskProgress).toBe(100)
    expect(result.overallProgress).toBe(20)
  })
})

describe('日期与截止信息', () => {
  it('todayISO 输出本地日期', () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('剩余天数与超期天数', () => {
    expect(deadlineInfo(dateOffset(5), 'active').text).toBe('剩余 5 天')
    expect(deadlineInfo(dateOffset(-3), 'active').text).toBe('已超期 3 天')
    expect(deadlineInfo(dateOffset(-3), 'active').tone).toBe('danger')
    expect(deadlineInfo(dateOffset(5), 'done').text).toBe('已完成')
    expect(deadlineInfo(null, 'active').text).toBe('')
  })

  it('格式化日期与时间', () => {
    expect(formatDate('2026-12-21')).toBe('2026-12-21')
    expect(formatDate(null)).toBe('—')
    expect(formatDateTime(null)).toBe('—')
    expect(formatDateTime('2026-12-21T03:04:05.000Z')).toMatch(/^\d{2}-\d{2} \d{2}:\d{2}$/)
  })
})
