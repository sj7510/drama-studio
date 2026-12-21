<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { MemberSummary } from '@shared/types'
import PageHeader from '../components/PageHeader.vue'
import MemberAvatar from '../components/MemberAvatar.vue'
import MemberFormDialog from '../components/MemberFormDialog.vue'
import EmptyState from '../components/EmptyState.vue'
import Icon from '../components/Icon.vue'
import { call } from '../composables/useApi'
import { confirmAction } from '../composables/useConfirm'

const members = ref<MemberSummary[]>([])
const loading = ref(true)
const showForm = ref(false)
const editing = ref<MemberSummary | null>(null)

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

async function load(): Promise<void> {
  loading.value = true
  const data = await call(window.api.members.list())
  if (data) members.value = data
  loading.value = false
}

function openCreate(): void {
  editing.value = null
  showForm.value = true
}

function openEdit(member: MemberSummary): void {
  editing.value = member
  showForm.value = true
}

async function onSaved(): Promise<void> {
  showForm.value = false
  await load()
}

async function removeMember(member: MemberSummary): Promise<void> {
  const impact = await call(window.api.members.impact(member.id))
  if (!impact) return

  const projectText = impact.projectNames.length
    ? impact.projectNames.map((name) => escapeHtml(name)).join('、')
    : '无'
  const trashNote = impact.trashProjectCount
    ? `<br/>另有 <b>${impact.trashProjectCount}</b> 个回收站项目中的关联与负责人会被一并清理。`
    : ''

  const confirmed = await confirmAction({
    title: '删除成员',
    message:
      `确定删除成员 <b>${escapeHtml(impact.memberName)}</b> 吗？<br/>` +
      `该成员关联 <b>${impact.projectNames.length}</b> 个项目（${projectText}），` +
      `当前负责 <b>${impact.episodeCount}</b> 集。<br/>` +
      `删除后将自动从这些项目中移除，其负责的剧集负责人变为「未分配」。` +
      trashNote +
      `<br/><br/>此操作不可撤销。`,
    confirmText: '确认删除',
    danger: true
  })
  if (!confirmed) return

  const ok = await call(window.api.members.delete(member.id), '成员已删除')
  if (ok) await load()
}

onMounted(load)
</script>

<template>
  <div class="page">
    <PageHeader title="成员">
      <span class="text-muted" style="font-size: 12px">成员信息修改会同步到所有关联项目</span>
      <button class="btn btn--primary" type="button" @click="openCreate">
        <Icon name="plus" :size="14" />
        新建成员
      </button>
    </PageHeader>

    <div v-if="loading && members.length === 0" class="card card--pad text-muted">正在加载…</div>

    <EmptyState
      v-else-if="members.length === 0"
      title="还没有成员"
      desc="先添加团队成员，之后才能在项目里分配协作成员与剧集负责人"
    >
      <button class="btn btn--primary" type="button" @click="openCreate">新建成员</button>
    </EmptyState>

    <table v-else class="table">
      <thead>
        <tr>
          <th style="width: 190px">成员</th>
          <th style="width: 160px">角色 / 职责</th>
          <th>关联项目</th>
          <th style="width: 110px">负责剧集</th>
          <th style="width: 120px">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="member in members" :key="member.id">
          <td>
            <div class="row" style="gap: 9px">
              <MemberAvatar :name="member.name" :color="member.color" :size="28" />
              <b>{{ member.name }}</b>
            </div>
          </td>
          <td class="text-secondary">{{ member.role || '—' }}</td>
          <td class="text-secondary">
            <template v-if="member.projectNames.length">
              {{ member.projectNames.slice(0, 2).join('、') }}
              <span v-if="member.projectNames.length > 2" class="text-muted">
                等 {{ member.projectNames.length }} 个
              </span>
            </template>
            <span v-else class="text-muted">暂无</span>
          </td>
          <td class="num text-secondary">{{ member.episodeCount }} 集</td>
          <td>
            <div class="row" style="gap: 2px">
              <button class="btn btn--text" type="button" @click="openEdit(member)">编辑</button>
              <button class="btn btn--text btn--text-danger" type="button" @click="removeMember(member)">
                删除
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <MemberFormDialog
      v-if="showForm"
      :member="editing"
      @close="showForm = false"
      @saved="onSaved"
    />
  </div>
</template>
