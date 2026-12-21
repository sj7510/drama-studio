<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type {
  EpisodeStatus,
  MemberBrief,
  MemberSummary,
  ProjectDetail,
  TaskKey,
  TaskStatus
} from '@shared/types'
import {
  EPISODE_STATUS_META,
  PROJECT_STATUS_META,
  deadlineInfo,
  formatDate,
  projectStatusMeta
} from '@shared/domain'
import AppModal from '../components/AppModal.vue'
import EpisodeGrid from '../components/EpisodeGrid.vue'
import EpisodeTable from '../components/EpisodeTable.vue'
import Icon from '../components/Icon.vue'
import MemberAvatar from '../components/MemberAvatar.vue'
import ProgressBar from '../components/ProgressBar.vue'
import ProjectFormDialog from '../components/ProjectFormDialog.vue'
import StatusBadge from '../components/StatusBadge.vue'
import TaskList from '../components/TaskList.vue'
import EmptyState from '../components/EmptyState.vue'
import { call } from '../composables/useApi'
import { confirmAction } from '../composables/useConfirm'

const route = useRoute()
const router = useRouter()

const projectId = computed(() => String(route.params.id ?? ''))
const detail = ref<ProjectDetail | null>(null)
const members = ref<MemberSummary[]>([])
const loading = ref(true)
const filter = ref<'all' | EpisodeStatus>('all')
const viewMode = ref<'list' | 'card'>('list')
const showEdit = ref(false)
const showAppend = ref(false)
const appendCount = ref(10)
const appending = ref(false)
const showBatchAssign = ref(false)
const batchOwnerId = ref('')
const batchRangeStart = ref(1)
const batchRangeEnd = ref(10)
const batchAssigning = ref(false)

const memberBriefs = computed<MemberBrief[]>(() =>
  members.value.map((member) => ({ id: member.id, name: member.name, color: member.color }))
)

const counts = computed(() => {
  const result: Record<string, number> = { all: detail.value?.episodes.length ?? 0 }
  for (const meta of EPISODE_STATUS_META) result[meta.value] = 0
  for (const episode of detail.value?.episodes ?? []) result[episode.status] += 1
  return result
})

const filteredEpisodes = computed(() => {
  const list = detail.value?.episodes ?? []
  return filter.value === 'all' ? list : list.filter((episode) => episode.status === filter.value)
})

/** 批量分配预览：算出范围内实际要更新的集号 */
const batchPreview = computed(() => {
  if (!detail.value) return { nos: [] as number[], count: 0, valid: false, reason: '' }
  const total = detail.value.episodeTotal
  const s = Number(batchRangeStart.value)
  const e = Number(batchRangeEnd.value)
  if (!Number.isInteger(s) || !Number.isInteger(e) || s < 1) {
    return { nos: [], count: 0, valid: false, reason: '请输入有效的集数范围' }
  }
  if (e < s) {
    return { nos: [], count: 0, valid: false, reason: '结束集号不能小于开始集号' }
  }
  if (s > total) {
    return { nos: [], count: 0, valid: false, reason: `当前项目只有 ${total} 集` }
  }
  const end = Math.min(e, total)
  const nos: number[] = []
  for (let no = s; no <= end; no++) nos.push(no)
  return { nos, count: nos.length, valid: true, reason: '' }
})

const statusMeta = computed(() =>
  detail.value ? projectStatusMeta(detail.value.status) : PROJECT_STATUS_META[0]
)

const deadline = computed(() =>
  detail.value
    ? deadlineInfo(detail.value.plannedEndDate, detail.value.status)
    : { text: '', tone: 'muted' as const }
)

async function load(): Promise<void> {
  loading.value = true
  const data = await call(window.api.projects.get(projectId.value))
  detail.value = data
  loading.value = false
}

async function loadMembers(): Promise<void> {
  const list = await call(window.api.members.list())
  if (list) members.value = list
}

onMounted(() => {
  void load()
  void loadMembers()
})

watch(projectId, () => {
  filter.value = 'all'
  void load()
})

async function changeStatus(episodeNo: number, status: EpisodeStatus): Promise<void> {
  const updated = await call(
    window.api.episodes.updateStatus(projectId.value, episodeNo, status),
    `第 ${episodeNo} 集状态已更新`
  )
  if (updated) await load()
}

async function changeOwner(episodeNo: number, ownerId: string | null): Promise<void> {
  const updated = await call(
    window.api.episodes.updateOwner(projectId.value, episodeNo, ownerId),
    `第 ${episodeNo} 集负责人已更新`
  )
  if (updated) await load()
}

async function updateTask(taskKey: TaskKey, status: TaskStatus): Promise<void> {
  const tasks = await call(window.api.tasks.update(projectId.value, taskKey, status), '整剧工作已更新')
  if (tasks) await load()
}

async function moveToTrash(): Promise<void> {
  const confirmed = await confirmAction({
    title: '移入回收站',
    message: '项目移入回收站后，将从项目列表与统计数据中移除，可随时在回收站恢复。',
    confirmText: '移入回收站',
    danger: true
  })
  if (!confirmed) return
  const ok = await call(window.api.projects.softDelete(projectId.value), '项目已移入回收站')
  if (ok) router.push('/projects')
}

async function onEdited(): Promise<void> {
  showEdit.value = false
  await load()
}

function openAppend(): void {
  appendCount.value = 10
  showAppend.value = true
}

async function saveAppend(): Promise<void> {
  const count = Number(appendCount.value)
  if (!Number.isInteger(count) || count < 1 || count > 200) {
    await confirmAction({
      title: '追加集数',
      message: '追加集数需为 1 ~ 200 之间的整数。',
      confirmText: '知道了'
    })
    return
  }
  appending.value = true
  const result = await call(
    window.api.projects.appendEpisodes(projectId.value, count),
    `已追加 ${count} 集`
  )
  appending.value = false
  if (result) {
    showAppend.value = false
    await load()
  }
}

function openBatchAssign(): void {
  batchOwnerId.value = ''
  if (detail.value) {
    batchRangeStart.value = 1
    batchRangeEnd.value = detail.value.episodeTotal
  }
  showBatchAssign.value = true
}

async function saveBatchAssign(): Promise<void> {
  if (!batchPreview.value.valid || batchPreview.value.count === 0) return
  batchAssigning.value = true
  const result = await call(
    window.api.episodes.batchUpdateOwner(
      projectId.value,
      batchPreview.value.nos,
      batchOwnerId.value || null
    ),
    batchOwnerId.value
      ? `已批量分配 ${batchPreview.value.count} 集`
      : `已批量清空 ${batchPreview.value.count} 集负责人`
  )
  batchAssigning.value = false
  if (result) {
    showBatchAssign.value = false
    await load()
  }
}
</script>

<template>
  <div class="page">
    <div class="detail-nav">
      <button class="back-link" type="button" @click="router.push('/projects')">
        <Icon name="arrowLeft" :size="14" />
        返回项目列表
      </button>
    </div>

    <div v-if="loading && !detail" class="card card--pad text-muted">正在加载…</div>

    <EmptyState
      v-else-if="!detail"
      title="项目不存在或已被移入回收站"
      desc="请返回项目列表重新选择"
    >
      <button class="btn" type="button" @click="router.push('/projects')">返回项目列表</button>
    </EmptyState>

    <template v-else>
      <section class="detail-head card">
        <div class="detail-head__top">
          <div class="detail-head__title">
            <div class="row" style="gap: 10px">
              <h2>{{ detail.name }}</h2>
              <StatusBadge
                :label="statusMeta.label"
                :color="statusMeta.color"
                :bg="statusMeta.bg"
              />
            </div>
            <div class="detail-head__meta num">
              <span>开始 {{ formatDate(detail.startDate) }}</span>
              <span>预计完成 {{ formatDate(detail.plannedEndDate) }}</span>
              <span v-if="detail.actualEndDate">实际完成 {{ formatDate(detail.actualEndDate) }}</span>
              <span v-if="deadline.text" :class="{ 'is-danger': deadline.tone === 'danger' }">
                {{ deadline.text }}
              </span>
            </div>
          </div>

          <div class="row">
            <button class="btn" type="button" @click="showEdit = true">
              <Icon name="edit" :size="14" />
              编辑
            </button>
            <button class="btn btn--danger" type="button" @click="moveToTrash">
              移入回收站
            </button>
          </div>
        </div>

        <div class="overview">
          <div class="overview__item">
            <span class="overview__label">集完成度（仅「完成」计入）</span>
            <div class="overview__value num">
              {{ detail.episodeDone }} / {{ detail.episodeTotal }} 集
              <span>{{ detail.episodeProgress }}%</span>
            </div>
            <ProgressBar :value="detail.episodeProgress" :large="true" />
          </div>
          <div class="overview__item">
            <span class="overview__label">整剧工作</span>
            <div class="overview__value num">
              {{ detail.taskDone }} / 4 项
              <span>{{ detail.taskProgress }}%</span>
            </div>
            <ProgressBar :value="detail.taskProgress" :large="true" />
          </div>
          <div class="overview__item">
            <span class="overview__label">综合进度（集 80% + 工作 20%）</span>
            <div class="overview__value num">
              {{ detail.overallProgress }}<span>%</span>
            </div>
            <ProgressBar :value="detail.overallProgress" :large="true" />
          </div>
        </div>

        <div class="members-line">
          <span class="text-secondary">协作成员</span>
          <div v-if="detail.members.length" class="members-line__list">
            <span
              v-for="member in detail.members"
              :key="member.id"
              class="member-chip"
            >
              <MemberAvatar :name="member.name" :color="member.color" :size="20" />
              {{ member.name }}
            </span>
          </div>
          <span v-else class="text-muted">未分配</span>
        </div>
      </section>

      <div class="section-title">整部剧的其他工作</div>
      <TaskList :tasks="detail.tasks" @update="updateTask" />

      <div class="section-title">
        剧集进度
        <span class="section-title__count num">共 {{ detail.episodeTotal }} 集</span>
        <div class="section-title__extra">
          <button class="btn btn--text" type="button" @click="openBatchAssign">
            批量分配
          </button>
          <button class="btn btn--text" type="button" @click="openAppend">
            ＋ 追加集数
          </button>
          <div class="segmented">
            <button
              class="segmented__item"
              :class="{ 'is-active': viewMode === 'list' }"
              type="button"
              @click="viewMode = 'list'"
            >
              列表
            </button>
            <button
              class="segmented__item"
              :class="{ 'is-active': viewMode === 'card' }"
              type="button"
              @click="viewMode = 'card'"
            >
              卡片
            </button>
          </div>
        </div>
      </div>

      <div class="filters">
        <button
          class="chip"
          :class="{ 'is-active': filter === 'all' }"
          type="button"
          @click="filter = 'all'"
        >
          全部 <span class="chip__count">{{ counts.all }}</span>
        </button>
        <button
          v-for="meta in EPISODE_STATUS_META"
          :key="meta.value"
          class="chip"
          :class="{ 'is-active': filter === meta.value }"
          type="button"
          @click="filter = meta.value"
        >
          {{ meta.label }} <span class="chip__count">{{ counts[meta.value] }}</span>
        </button>
      </div>

      <EpisodeTable
        v-if="viewMode === 'list'"
        :episodes="filteredEpisodes"
        :members="memberBriefs"
        @status-change="changeStatus"
        @owner-change="changeOwner"
      />
      <EpisodeGrid
        v-else
        :episodes="filteredEpisodes"
        :members="memberBriefs"
        @status-change="changeStatus"
        @owner-change="changeOwner"
      />
    </template>

    <ProjectFormDialog
      v-if="showEdit && detail"
      :project="detail"
      @close="showEdit = false"
      @saved="onEdited"
    />

    <AppModal v-if="showAppend && detail" title="追加集数" small @close="showAppend = false">
      <div class="field">
        <label class="field__label">本次追加集数</label>
        <input v-model.number="appendCount" class="input num" type="number" min="1" max="200" />
        <span class="field__hint">
          当前 {{ detail.episodeTotal }} 集，追加后共
          {{ detail.episodeTotal + (Number(appendCount) || 0) }} 集（单项目上限 500 集）
        </span>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showAppend = false">取消</button>
        <button class="btn btn--primary" type="button" :disabled="appending" @click="saveAppend">
          {{ appending ? '追加中…' : '追加' }}
        </button>
      </template>
    </AppModal>

    <AppModal v-if="showBatchAssign && detail" title="批量分配负责人" small @close="showBatchAssign = false">
      <div class="field">
        <label class="field__label">负责人</label>
        <select v-model="batchOwnerId" class="select">
          <option value="">未分配（清空负责人）</option>
          <option v-for="member in members" :key="member.id" :value="member.id">
            {{ member.name }}
          </option>
        </select>
      </div>
      <div class="field">
        <label class="field__label">集数范围</label>
        <div class="range-row">
          <input v-model.number="batchRangeStart" class="input num" type="number" min="1" :max="detail.episodeTotal" />
          <span class="text-muted">到</span>
          <input v-model.number="batchRangeEnd" class="input num" type="number" min="1" :max="detail.episodeTotal" />
        </div>
        <span class="field__hint">
          当前项目共 {{ detail.episodeTotal }} 集；范围外的集号会自动忽略
        </span>
      </div>
      <div class="batch-preview">
        <template v-if="batchPreview.valid">
          <span class="text-muted">将更新</span>
          <b class="num">{{ batchPreview.count }}</b>
          <span class="text-muted">集（第 {{ batchPreview.nos[0] }} ~ {{ batchPreview.nos[batchPreview.nos.length - 1] }} 集）</span>
        </template>
        <span v-else class="text-muted">
          {{ batchPreview.reason || '请选择有效的集数范围' }}
        </span>
      </div>
      <template #footer>
        <button class="btn" type="button" @click="showBatchAssign = false">取消</button>
        <button
          class="btn btn--primary"
          type="button"
          :disabled="batchAssigning || !batchPreview.valid || batchPreview.count === 0"
          @click="saveBatchAssign"
        >
          {{ batchAssigning ? '分配中…' : '确认分配' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.detail-nav {
  margin-bottom: 10px;
}

.detail-head {
  padding: 16px 18px;
}

.detail-head__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.detail-head__title h2 {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.4;
}

.detail-head__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 7px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.detail-head__meta .is-danger {
  color: var(--color-danger);
}

.overview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  margin-top: 16px;
  padding-top: 15px;
  border-top: 1px solid #f1f3f6;
}

.overview__item {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 0 20px;
  border-left: 1px solid var(--color-border);
}

.overview__item:first-child {
  padding-left: 0;
  border-left: none;
}

.overview__label {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.overview__value {
  font-size: 19px;
  font-weight: 600;
  line-height: 1.2;
}

.overview__value span {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-left: 4px;
}

.members-line {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px solid #f1f3f6;
  font-size: 12.5px;
}

.members-line__list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.member-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px 2px 2px;
  border-radius: var(--radius-pill);
  background: #f5f6f8;
  color: var(--color-text-secondary);
}

.section-title__count {
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-muted);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 11px;
}

.range-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.range-row .input {
  flex: 1;
}

.batch-preview {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 10px 12px;
  margin-top: 6px;
  border-radius: var(--radius-sm);
  background: #f5f6f8;
  font-size: 12.5px;
}
</style>
