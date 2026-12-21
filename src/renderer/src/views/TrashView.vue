<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { TrashItem } from '@shared/types'
import { formatDate, formatDateTime } from '@shared/domain'
import PageHeader from '../components/PageHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import { call } from '../composables/useApi'
import { confirmAction } from '../composables/useConfirm'

const items = ref<TrashItem[]>([])
const loading = ref(true)

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

async function load(): Promise<void> {
  loading.value = true
  const data = await call(window.api.projects.listTrash())
  if (data) items.value = data
  loading.value = false
}

async function restore(item: TrashItem): Promise<void> {
  const ok = await call(window.api.projects.restore(item.id), '项目已恢复')
  if (ok) await load()
}

async function purge(item: TrashItem): Promise<void> {
  const confirmed = await confirmAction({
    title: '彻底删除项目',
    message: `将永久删除「${escapeHtml(item.name)}」及其 ${item.episodeTotal} 集记录，删除后无法恢复。` +
      '确定继续吗？',
    confirmText: '彻底删除',
    danger: true
  })
  if (!confirmed) return
  const ok = await call(window.api.projects.purge(item.id), '项目已彻底删除')
  if (ok) await load()
}

onMounted(load)
</script>

<template>
  <div class="page">
    <PageHeader title="回收站" />

    <div class="hint-bar">回收站中的项目不参与统计与项目列表，可随时恢复。</div>

    <div v-if="loading && items.length === 0" class="card card--pad text-muted">正在加载…</div>

    <EmptyState
      v-else-if="items.length === 0"
      title="回收站是空的"
      desc="在项目详情页点「移入回收站」后，项目会出现在这里"
    />

    <table v-else class="table">
      <thead>
        <tr>
          <th>项目名称</th>
          <th style="width: 90px">集数</th>
          <th style="width: 140px">开始时间</th>
          <th style="width: 150px">移入时间</th>
          <th style="width: 160px">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.id">
          <td><b>{{ item.name }}</b></td>
          <td class="num text-secondary">{{ item.episodeTotal }} 集</td>
          <td class="num text-secondary">{{ formatDate(item.startDate) }}</td>
          <td class="num text-muted">{{ formatDateTime(item.deletedAt) }}</td>
          <td>
            <div class="row" style="gap: 6px">
              <button class="btn btn--sm" type="button" @click="restore(item)">恢复</button>
              <button class="btn btn--sm btn--danger" type="button" @click="purge(item)">
                彻底删除
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
