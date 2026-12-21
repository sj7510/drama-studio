import { transaction } from '../db'
import { newId, nowISO } from '../util/id'
import { MEMBER_COLORS } from '../../shared/domain'
import type {
  CreateMemberInput,
  MemberImpact,
  MemberSummary,
  UpdateMemberInput
} from '../../shared/types'
import * as memberRepo from '../db/repo/members'

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

function normalizeName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name) throw new Error('姓名不能为空')
  if (name.length > 20) throw new Error('姓名不能超过 20 个字符')
  return name
}

function normalizeRole(value: unknown): string {
  const role = typeof value === 'string' ? value.trim() : ''
  if (role.length > 30) throw new Error('角色/职责不能超过 30 个字符')
  return role
}

function normalizeColor(value: unknown): string {
  return typeof value === 'string' && COLOR_PATTERN.test(value) ? value : MEMBER_COLORS[0]
}

export function listMembers(): MemberSummary[] {
  return memberRepo.list()
}

export function createMember(input: CreateMemberInput): { id: string } {
  const id = newId()
  const now = nowISO()
  memberRepo.insertMember(
    id,
    {
      name: normalizeName(input.name),
      role: normalizeRole(input.role),
      color: normalizeColor(input.color)
    },
    now
  )
  return { id }
}

export function updateMember(id: string, patch: UpdateMemberInput): void {
  if (!memberRepo.exists(id)) throw new Error('成员不存在')
  const next: UpdateMemberInput = {}
  if (patch.name !== undefined) next.name = normalizeName(patch.name)
  if (patch.role !== undefined) next.role = normalizeRole(patch.role)
  if (patch.color !== undefined) next.color = normalizeColor(patch.color)
  memberRepo.updateMember(id, next, nowISO())
}

export function getMemberImpact(id: string): MemberImpact {
  return memberRepo.impact(id)
}

export function deleteMember(id: string): void {
  if (!memberRepo.exists(id)) throw new Error('成员不存在')
  transaction(() => {
    memberRepo.deleteMemberCascade(id)
  })
}
